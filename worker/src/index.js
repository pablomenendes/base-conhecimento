import "../../base-conhecimento-formato.js";
import { buscarConteudos, carregarConhecimento, limparCacheConhecimento } from "./knowledge.js";

const FORMATO = globalThis.SIG2000_FORMATO;
import { mcpHttp } from "./mcp.js";
import { listarLacunas, responderComIA } from "./answer.js";

const DEFAULT_MODULES = [
  "Clientes",
  "Compras",
  "Produtos",
  "Financeiro",
  "Vendas",
  "Gerencial",
  "NF-e",
];
const MAX_BODY_BYTES = 50_000_000;
const MAX_CONTENT_BYTES = 1_850_000;

function json(value, status = 200, origin = "", extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin",
    ...extraHeaders,
  };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(value), { status, headers });
}

// Leitura pública com ETag: o navegador revalida e recebe 304 sem baixar
// a base inteira (com imagens) a cada carregamento.
async function jsonComEtag(request, value, origin, cacheControl) {
  const body = JSON.stringify(value);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
  const etag = '"' + [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32) + '"';
  const headers = {
    "Cache-Control": cacheControl,
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin",
  };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  if ((request.headers.get("If-None-Match") || "").includes(etag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(body, {
    status: 200,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

// Registro do banco em qualquer formato antigo sai normalizado no v2;
// se nem assim for válido, sai como está — leitura nunca apaga dado.
function normalizarOuOriginal(bruto) {
  return FORMATO.normalizarRegistro(bruto) || bruto;
}

function error(message, status, origin) {
  return json({ error: message }, status, origin);
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin") || "";
  return origin && origin === env.CORS_ORIGIN ? origin : "";
}

function hasAdminAccess(request, env) {
  const supplied = request.headers.get("Authorization") || "";
  return Boolean(env.ADMIN_TOKEN) && supplied === `Bearer ${env.ADMIN_TOKEN}`;
}

async function limiteExcedido(limiter, request) {
  if (!limiter || typeof limiter.limit !== "function") return false;
  try {
    const ip = request.headers.get("CF-Connecting-IP") || "sem-ip";
    const { success } = await limiter.limit({ key: ip });
    return !success;
  } catch {
    return false;
  }
}

async function negarAdmin(request, env, origin) {
  if (await limiteExcedido(env.AUTH_RATE_LIMITER, request)) {
    return error("Muitas tentativas de acesso. Aguarde um minuto e tente novamente.", 429, origin);
  }
  return error("Senha administrativa incorreta.", 401, origin);
}

async function readJson(request) {
  const declaredSize = Number(request.headers.get("Content-Length") || 0);
  if (declaredSize > MAX_BODY_BYTES) throw new HttpError("Envio excede 50 MB.", 413);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    throw new HttpError("Envio excede 50 MB.", 413);
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError("JSON inválido.", 400);
  }
}

class HttpError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function cleanContents(value, allowedModules) {
  if (!Array.isArray(value) || value.length > 10_000) {
    throw new HttpError("contents deve ser uma lista com até 10.000 registros.", 400);
  }
  if (!value.length) {
    throw new HttpError("A lista de conteúdos está vazia. Nada foi alterado, para proteger a base de uma exclusão acidental.", 400);
  }
  const seenIds = new Set();
  return value.map((input) => {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new HttpError("Registro inválido.", 400);
    }
    if (typeof input.id !== "string" || !input.id.startsWith("custom-") || input.id.length > 100) {
      throw new HttpError("ID inválido.", 400);
    }
    if (seenIds.has(input.id)) throw new HttpError("ID duplicado.", 400);
    seenIds.add(input.id);
    if (!["guia", "erro"].includes(input.tipo) || !allowedModules.has(input.mod)) {
      throw new HttpError("Módulo ou tipo inválido.", 400);
    }
    if (typeof input.titulo !== "string" || !input.titulo.trim() || input.titulo.length > 140) {
      throw new HttpError("Título inválido.", 400);
    }
    const menu = input.menu ?? "";
    if (typeof menu !== "string" || menu.length > 12 || (menu && !/^\d+$/.test(menu))) {
      throw new HttpError("Número de menu inválido.", 400);
    }
    // Grava sempre no formato único v2. Cliente antigo (editorHtml) e
    // cliente novo (secoes) são aceitos; o que vai para o banco é o
    // registro normalizado, sem os campos legados duplicados.
    const item = FORMATO.registroParaGravar({ ...input, personalizado: true });
    const temConteudo = item && (item.secoes.some(secao =>
      (secao.texto && secao.texto.trim()) || (secao.html && FORMATO.htmlParaTexto(secao.html))) ||
      item.imagem || item.video);
    if (!item || !temConteudo) {
      throw new HttpError("Conteúdo vazio ou inválido.", 400);
    }
    const contentJson = JSON.stringify(item);
    if (new TextEncoder().encode(contentJson).byteLength > MAX_CONTENT_BYTES) {
      throw new HttpError("O registro excede o limite de 1,85 MB do banco. Reduza ou divida as imagens.", 413);
    }
    return {
      item,
      contentJson,
      params: [item.id, item.mod, item.tipo, item.titulo, item.menu, contentJson, new Date().toISOString()],
    };
  });
}

async function writeContents(request, env, origin, replace) {
  if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
  try {
    const payload = await readJson(request);
    const customModules = await env.DB.prepare("SELECT name FROM knowledge_modules").all();
    const allowedModules = new Set([
      ...DEFAULT_MODULES,
      ...(customModules.results || []).map((row) => row.name),
    ]);
    const entries = cleanContents(payload?.contents, allowedModules);
    const stamp = new Date().toISOString();
    const statements = [];
    if (replace) statements.push(env.DB.prepare("DELETE FROM knowledge_contents"));
    const upsert = env.DB.prepare(`
      INSERT INTO knowledge_contents(id, module, kind, title, menu_number, content_json, updated_at)
      VALUES(?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        module=excluded.module,
        kind=excluded.kind,
        title=excluded.title,
        menu_number=excluded.menu_number,
        content_json=excluded.content_json,
        updated_at=excluded.updated_at
    `);
    for (const entry of entries) {
      entry.params[6] = stamp;
      statements.push(upsert.bind(...entry.params));
    }
    if (statements.length) await env.DB.batch(statements);
    limparCacheConhecimento(env);
    return json({ ok: true, saved: entries.length, updatedAt: stamp }, 200, origin);
  } catch (cause) {
    if (cause instanceof HttpError) return error(cause.message, cause.status, origin);
    console.error("Failed to save content", cause);
    return error("Não foi possível salvar os conteúdos no banco.", 500, origin);
  }
}

// --- Comandos SQL (tela "Comandos SQL", só para quem está logado) ---
// Tabela separada de knowledge_contents de propósito: comando SQL nunca
// entra na listagem pública (/api/contents), na busca, no assistente ou
// no MCP, que só leem knowledge_contents + registros do repositório.
// A tabela é criada na primeira chamada autenticada (o workflow de
// publicação só faz deploy, sem aplicar migrations); a migration
// 0002_sql_commands.sql registra o mesmo desenho para o banco.
let tabelaSqlPronta = false;
async function garantirTabelaSql(env) {
  if (tabelaSqlPronta) return;
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS sql_commands (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('select', 'update')),
    command_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`).run();
  tabelaSqlPronta = true;
}

function cleanSqlCommand(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError("Comando inválido.", 400);
  }
  if (typeof input.id !== "string" || !input.id.startsWith("sql-") || input.id.length > 100) {
    throw new HttpError("ID inválido.", 400);
  }
  const { erros, avisos } = FORMATO.validarComandoSql(input);
  if (erros.length) throw new HttpError(erros[0], 400);
  const item = FORMATO.normalizarComandoSql(input);
  if (!item) throw new HttpError("Comando inválido.", 400);
  return { item, avisos };
}

async function listarComandosSql(env) {
  await garantirTabelaSql(env);
  const result = await env.DB.prepare(
    "SELECT command_json FROM sql_commands ORDER BY kind, title COLLATE NOCASE").all();
  return (result.results || [])
    .map((row) => FORMATO.normalizarComandoSql(JSON.parse(row.command_json)))
    .filter(Boolean);
}


async function handle(request, env) {
  const origin = allowedOrigin(request, env);
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === "POST" && path === "/api/admin/verify") {
    return hasAdminAccess(request, env)
      ? json({ ok: true }, 200, origin)
      : negarAdmin(request, env, origin);
  }

  if (request.method === "POST" && path === "/api/knowledge/answer") {
    if (await limiteExcedido(env.AI_RATE_LIMITER, request)) {
      return error("Muitas perguntas em pouco tempo. Aguarde um minuto e tente novamente.", 429, origin);
    }
    let payload;
    try { payload = await request.json(); }
    catch { return error("JSON inválido.", 400, origin); }
    try {
      const result = await responderComIA(payload?.pergunta, env, payload?.historico);
      return json(result.body, result.status, origin);
    } catch {
      return error("Não foi possível consultar a base.", 503, origin);
    }
  }

  if (path === "/mcp") {
    const caller = request.headers.get("Origin");
    if (caller && caller !== url.origin && !allowedOrigin(request, env)) return new Response(null, { status: 403 });
    return mcpHttp(request, env);
  }

  if (request.method === "GET" && (path === "/api/knowledge/search" ||
      path === "/api/knowledge/modules" || path.startsWith("/api/knowledge/tutorial/"))) {
    try {
      const { registros, modulos } = await carregarConhecimento(env);
      if (path === "/api/knowledge/modules") return jsonComEtag(request, { modulos }, origin, "public, max-age=30");
      if (path.startsWith("/api/knowledge/tutorial/")) {
        const id = decodeURIComponent(path.slice("/api/knowledge/tutorial/".length));
        const registro = registros.find(d => d.id === id);
        return registro ? jsonComEtag(request, registro, origin, "public, max-age=30") : error("Registro não encontrado.", 404, origin);
      }
      const p = url.searchParams;
      let resultados;
      try {
        resultados = buscarConteudos(registros, {
          q: p.get("q") || "", modulo: p.get("modulo") || "", menu: p.get("menu") || "",
          limite: p.has("limite") ? Number(p.get("limite")) : 10,
        });
      } catch (cause) {
        return error(cause.message, 400, origin);
      }
      return jsonComEtag(request, { resultados }, origin, "public, max-age=30");
    } catch {
      return error("Não foi possível consultar a base.", 500, origin);
    }
  }

  if (request.method === "OPTIONS" && path.startsWith("/api/")) {
    const headers = new Headers({
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "600",
      Vary: "Origin",
    });
    if (origin) headers.set("Access-Control-Allow-Origin", origin);
    return new Response(null, { status: 204, headers });
  }

  if (request.method === "GET" && path === "/api/health") {
    try {
      await env.DB.prepare("SELECT 1").first();
      return json({ ok: true, storage: "cloudflare-d1" }, 200, origin);
    } catch {
      return error("Banco indisponível.", 503, origin);
    }
  }

  if (request.method === "GET" && path === "/api/modules") {
    try {
      const result = await env.DB.prepare("SELECT slug, name FROM knowledge_modules ORDER BY name COLLATE NOCASE").all();
      return jsonComEtag(request, { modules: result.results || [] }, origin, "no-cache");
    } catch {
      return error("Não foi possível ler os módulos.", 500, origin);
    }
  }

  if (request.method === "GET" && path === "/api/contents") {
    try {
      const result = await env.DB.prepare("SELECT content_json FROM knowledge_contents ORDER BY menu_number, title").all();
      return jsonComEtag(request, {
        contents: (result.results || []).map((row) => normalizarOuOriginal(JSON.parse(row.content_json))),
      }, origin, "no-cache");
    } catch {
      return error("Não foi possível ler os conteúdos.", 500, origin);
    }
  }

  // Backup manual completo (conteúdos + módulos), só para admin. O formato é
  // o mesmo aceito pela importação do site (campo "contents").
  if (request.method === "GET" && path === "/api/admin/backup") {
    if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
    try {
      const [contents, modules, sqlCommands] = await Promise.all([
        env.DB.prepare("SELECT content_json FROM knowledge_contents ORDER BY menu_number, title").all(),
        env.DB.prepare("SELECT slug, name FROM knowledge_modules ORDER BY name COLLATE NOCASE").all(),
        listarComandosSql(env),
      ]);
      const exportedAt = new Date().toISOString();
      return json({
        version: 2,
        exportedAt,
        contents: (contents.results || []).map((row) => normalizarOuOriginal(JSON.parse(row.content_json))),
        modules: modules.results || [],
        sqlCommands,
      }, 200, origin, {
        "Content-Disposition": `attachment; filename="base-conhecimento-backup-${exportedAt.slice(0, 10)}.json"`,
      });
    } catch {
      return error("Não foi possível gerar o backup.", 500, origin);
    }
  }

  // Perguntas do assistente sem fonte relevante: fila de lacunas de conteúdo.
  if (request.method === "GET" && path === "/api/admin/gaps") {
    if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
    try {
      return json({ lacunas: await listarLacunas(env) }, 200, origin);
    } catch {
      return error("Não foi possível listar as lacunas.", 500, origin);
    }
  }

  // Comandos SQL: leitura e escrita exigem login (senha admin). Visitante
  // não lista, não busca e não recebe comando nenhum por aqui.
  if (request.method === "GET" && path === "/api/admin/sql-commands") {
    if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
    try {
      return json({ commands: await listarComandosSql(env) }, 200, origin);
    } catch {
      return error("Não foi possível ler os comandos SQL.", 500, origin);
    }
  }
  if (request.method === "POST" && path === "/api/admin/sql-commands") {
    if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
    try {
      const payload = await readJson(request);
      const { item, avisos } = cleanSqlCommand(payload?.command);
      await garantirTabelaSql(env);
      const stamp = new Date().toISOString();
      const existente = await env.DB.prepare(
        "SELECT created_at FROM sql_commands WHERE id = ?").bind(item.id).first();
      item.createdAt = existente?.created_at || item.createdAt || stamp;
      item.updatedAt = stamp;
      await env.DB.prepare(`
        INSERT INTO sql_commands(id, title, kind, command_json, created_at, updated_at)
        VALUES(?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title=excluded.title,
          kind=excluded.kind,
          command_json=excluded.command_json,
          updated_at=excluded.updated_at
      `).bind(item.id, item.titulo, item.tipo, JSON.stringify(item), item.createdAt, stamp).run();
      return json({ ok: true, command: item, avisos }, existente ? 200 : 201, origin);
    } catch (cause) {
      if (cause instanceof HttpError) return error(cause.message, cause.status, origin);
      console.error("Failed to save SQL command", cause);
      return error("Não foi possível salvar o comando SQL.", 500, origin);
    }
  }
  if (request.method === "DELETE" && path.startsWith("/api/admin/sql-commands/")) {
    if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
    const id = decodeURIComponent(path.slice("/api/admin/sql-commands/".length));
    if (!id.startsWith("sql-") || id.length > 100) return error("ID inválido.", 400, origin);
    try {
      await garantirTabelaSql(env);
      await env.DB.prepare("DELETE FROM sql_commands WHERE id = ?").bind(id).run();
      return json({ ok: true }, 200, origin);
    } catch {
      return error("Não foi possível excluir o comando SQL.", 500, origin);
    }
  }

  if (request.method === "POST" && path === "/api/modules") {
    if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
    try {
      const item = await readJson(request);
      const slug = item?.slug;
      const name = typeof item?.name === "string" ? item.name.trim() : "";
      if (typeof slug !== "string" || !/^[a-z0-9]{2,30}$/.test(slug)) {
        throw new HttpError("Identificador do módulo inválido.", 400);
      }
      if (name.length < 2 || name.length > 40) {
        throw new HttpError("O nome deve ter entre 2 e 40 caracteres.", 400);
      }
      const createdAt = new Date().toISOString();
      await env.DB.prepare("INSERT INTO knowledge_modules(slug, name, created_at) VALUES(?, ?, ?)")
        .bind(slug, name, createdAt).run();
      limparCacheConhecimento(env);
      return json({ ok: true, slug, name, createdAt }, 201, origin);
    } catch (cause) {
      if (cause instanceof HttpError) return error(cause.message, cause.status, origin);
      if (String(cause?.message || "").includes("UNIQUE constraint failed")) {
        return error("Módulo ou nome já existe.", 409, origin);
      }
      return error("Não foi possível criar o módulo.", 500, origin);
    }
  }

  if (request.method === "PUT" && path === "/api/item") {
    return writeContents(request, env, origin, false);
  }
  if (request.method === "PUT" && path === "/api/contents") {
    return writeContents(request, env, origin, true);
  }
  if (request.method === "DELETE" && path.startsWith("/api/item/")) {
    if (!hasAdminAccess(request, env)) return negarAdmin(request, env, origin);
    const id = decodeURIComponent(path.slice("/api/item/".length));
    if (!id.startsWith("custom-") || id.length > 100) return error("ID inválido.", 400, origin);
    try {
      await env.DB.prepare("DELETE FROM knowledge_contents WHERE id = ?").bind(id).run();
      limparCacheConhecimento(env);
      return json({ ok: true }, 200, origin);
    } catch {
      return error("Não foi possível excluir o conteúdo.", 500, origin);
    }
  }
  return error("Rota não encontrada.", 404, origin);
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (cause) {
      console.error("Unhandled API error", cause);
      return error("Erro interno da API.", 500, allowedOrigin(request, env));
    }
  },
};
