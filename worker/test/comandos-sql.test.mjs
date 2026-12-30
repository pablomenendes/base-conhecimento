import test from "node:test";
import assert from "node:assert/strict";
import "../../base-conhecimento-formato.js";
import { buscarConteudos, carregarConhecimento, limparCacheConhecimento } from "../src/knowledge.js";
import { responderComIA } from "../src/answer.js";
import { executarFerramenta } from "../src/mcp.js";
import worker from "../src/index.js";

const FORMATO = globalThis.SIG2000_FORMATO;
const TOKEN = "senha-de-teste";

// Banco falso com estado: conteúdos públicos e comandos SQL em tabelas
// separadas, como no D1. CREATE TABLE é aceito e ignorado.
function bancoFalso() {
  const contents = new Map();
  const commands = new Map();
  const db = {
    contents,
    commands,
    prepare(sql) {
      let params = [];
      const stmt = {
        sql,
        bind(...args) { params = args; return stmt; },
        get params() { return params; },
        async all() {
          if (sql.includes("FROM sql_commands")) {
            return { results: [...commands.values()]
              .sort((a, b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title))
              .map(row => ({ command_json: row.command_json })) };
          }
          if (sql.includes("knowledge_modules")) return { results: [] };
          if (sql.includes("knowledge_contents")) {
            return { results: [...contents.values()].map(row => ({ content_json: row.content_json })) };
          }
          return { results: [] };
        },
        async first() {
          if (sql.includes("FROM sql_commands")) {
            const row = commands.get(params[0]);
            return row ? { created_at: row.created_at } : null;
          }
          return { ok: 1 };
        },
        async run() {
          if (sql.startsWith("CREATE TABLE")) return { success: true };
          if (sql.includes("INSERT INTO sql_commands")) {
            const [id, title, kind, command_json, created_at, updated_at] = params;
            commands.set(id, { id, title, kind, command_json, created_at, updated_at });
          } else if (sql.includes("DELETE FROM sql_commands")) {
            commands.delete(params[0]);
          } else if (sql.includes("DELETE FROM knowledge_contents WHERE")) {
            contents.delete(params[0]);
          }
          return { success: true };
        },
      };
      return stmt;
    },
    async batch(statements) {
      for (const stmt of statements) {
        if (stmt.sql === "DELETE FROM knowledge_contents") contents.clear();
        else if (stmt.sql.includes("INSERT INTO knowledge_contents")) {
          const [id, module, kind, title, menu_number, content_json, updated_at] = stmt.params;
          contents.set(id, { id, module, kind, title, menu_number, content_json, updated_at });
        } else await stmt.run();
      }
      return statements.map(() => ({ success: true }));
    },
  };
  return db;
}

function ambiente(db) {
  return {
    DB: db,
    ADMIN_TOKEN: TOKEN,
    CORS_ORIGIN: "https://pablomenendes.github.io",
    WORKERS_AI_FREE_CONFIRMED: "true",
    AI: { run: async () => ({ response: "Resposta de teste [1]." }) },
  };
}

const chamar = (env, path, { method = "GET", token = "", body } = {}) =>
  worker.fetch(new Request("https://api.exemplo" + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }), env);

const COMANDO = {
  id: "sql-teste1",
  titulo: "Corrigir status do pedido travado",
  tipo: "update",
  descricao: "Destrava pedido preso no faturamento",
  sql: "UPDATE pedidos SET status = 'ABERTO' WHERE id = 123;",
  tags: "pedidos, faturamento",
};

test("validação: tipo × SQL, UPDATE sem WHERE e vários comandos", () => {
  assert.deepEqual(
    FORMATO.validarComandoSql({ titulo: "x", tipo: "select", sql: "SELECT * FROM produtos WHERE id = 1" }),
    { erros: [], avisos: [] });
  assert.match(
    FORMATO.validarComandoSql({ titulo: "x", tipo: "select", sql: "DELETE FROM produtos" }).erros[0],
    /começa com DELETE/);
  assert.match(
    FORMATO.validarComandoSql({ titulo: "x", tipo: "update", sql: "SELECT * FROM produtos" }).erros[0],
    /começa com SELECT/);
  const semWhere = FORMATO.validarComandoSql({ titulo: "x", tipo: "update", sql: "UPDATE produtos SET ativo = 0" });
  assert.equal(semWhere.erros.length, 0);
  assert.match(semWhere.avisos[0], /não tem WHERE/);
  // WHERE dentro de texto entre aspas não conta como WHERE de verdade.
  assert.match(
    FORMATO.validarComandoSql({ titulo: "x", tipo: "update", sql: "UPDATE t SET obs = 'where id=1'" }).avisos[0],
    /não tem WHERE/);
  assert.match(
    FORMATO.validarComandoSql({ titulo: "x", tipo: "select", sql: "SELECT 1; SELECT 2" }).avisos[0],
    /mais de um comando/);
  assert.ok(FORMATO.validarComandoSql({ titulo: "", tipo: "select", sql: "" }).erros.length >= 2);
  // WITH ... SELECT é legítimo.
  assert.deepEqual(
    FORMATO.validarComandoSql({ titulo: "x", tipo: "select", sql: "WITH t AS (SELECT 1) SELECT * FROM t" }).erros,
    []);
});

test("visitante não lista, não cria e não exclui comandos SQL", async () => {
  const db = bancoFalso();
  const env = ambiente(db);
  assert.equal((await chamar(env, "/api/admin/sql-commands")).status, 401);
  assert.equal((await chamar(env, "/api/admin/sql-commands", { token: "errada" })).status, 401);
  assert.equal((await chamar(env, "/api/admin/sql-commands",
    { method: "POST", body: { command: COMANDO } })).status, 401);
  assert.equal((await chamar(env, "/api/admin/sql-commands/" + COMANDO.id,
    { method: "DELETE" })).status, 401);
  assert.equal(db.commands.size, 0);
});

test("logado adiciona, lista, edita e exclui comandos SQL", async () => {
  const db = bancoFalso();
  const env = ambiente(db);
  const criado = await chamar(env, "/api/admin/sql-commands",
    { method: "POST", token: TOKEN, body: { command: COMANDO } });
  assert.equal(criado.status, 201);
  const criadoJson = await criado.json();
  assert.equal(criadoJson.command.tipo, "update");
  assert.deepEqual(criadoJson.command.tags, ["pedidos", "faturamento"]);
  assert.ok(criadoJson.command.createdAt);

  const lista = await (await chamar(env, "/api/admin/sql-commands", { token: TOKEN })).json();
  assert.equal(lista.commands.length, 1);
  assert.equal(lista.commands[0].sql, COMANDO.sql);

  const editado = await chamar(env, "/api/admin/sql-commands", {
    method: "POST", token: TOKEN,
    body: { command: { ...COMANDO, titulo: "Destravar pedido", sql: "UPDATE pedidos SET status = 'ABERTO'" } },
  });
  assert.equal(editado.status, 200);
  const editadoJson = await editado.json();
  assert.equal(editadoJson.command.titulo, "Destravar pedido");
  assert.equal(editadoJson.command.createdAt, criadoJson.command.createdAt);
  assert.match(editadoJson.avisos[0], /não tem WHERE/);

  // Tipo trocado em relação ao SQL é recusado na escrita.
  const recusado = await chamar(env, "/api/admin/sql-commands", {
    method: "POST", token: TOKEN,
    body: { command: { ...COMANDO, id: "sql-teste2", tipo: "select" } },
  });
  assert.equal(recusado.status, 400);

  assert.equal((await chamar(env, "/api/admin/sql-commands/" + COMANDO.id,
    { method: "DELETE", token: TOKEN })).status, 200);
  const depois = await (await chamar(env, "/api/admin/sql-commands", { token: TOKEN })).json();
  assert.equal(depois.commands.length, 0);
});

test("comando SQL não vaza para leitura pública, busca, assistente nem MCP", async () => {
  const db = bancoFalso();
  const env = ambiente(db);
  await chamar(env, "/api/admin/sql-commands",
    { method: "POST", token: TOKEN, body: { command: COMANDO } });
  limparCacheConhecimento(env);

  const publicos = await (await chamar(env, "/api/contents")).text();
  assert.ok(!publicos.includes("Corrigir status do pedido travado"), "listagem pública sem comando");
  assert.ok(!publicos.includes("UPDATE pedidos"), "listagem pública sem SQL");

  const busca = await (await chamar(env,
    "/api/knowledge/search?q=" + encodeURIComponent("status pedido travado"))).text();
  assert.ok(!busca.includes("sql-teste1"), "busca pública sem comando");

  const tutorial = await chamar(env, "/api/knowledge/tutorial/sql-teste1");
  assert.equal(tutorial.status, 404);

  const { registros } = await carregarConhecimento(env);
  assert.ok(!registros.some(d => d.id === "sql-teste1"));
  assert.ok(!buscarConteudos(registros, { q: "status pedido travado" })
    .some(d => d.id === "sql-teste1"));

  const resposta = await responderComIA("como corrigir status do pedido travado?", env, []);
  assert.ok(!JSON.stringify(resposta.body).includes("UPDATE pedidos"),
    "assistente não recebe o comando");

  await assert.rejects(() => executarFerramenta("obter_tutorial", { id: "sql-teste1" }, env),
    /não encontrado/);
  const mcpBusca = await executarFerramenta("buscar_conteudo",
    { q: "status pedido travado" }, env);
  assert.ok(!JSON.stringify(mcpBusca).includes("sql-teste1"), "MCP sem comando");

  // Backup continua exigindo login; logado, inclui os comandos.
  assert.equal((await chamar(env, "/api/admin/backup")).status, 401);
  const backup = await (await chamar(env, "/api/admin/backup", { token: TOKEN })).json();
  assert.equal(backup.sqlCommands.length, 1);
  assert.equal(backup.sqlCommands[0].id, "sql-teste1");
});

test("substituir conteúdos públicos não apaga comandos SQL", async () => {
  const db = bancoFalso();
  const env = ambiente(db);
  await chamar(env, "/api/admin/sql-commands",
    { method: "POST", token: TOKEN, body: { command: COMANDO } });
  const guia = {
    id: "custom-guia1", tipo: "guia", mod: "Produtos", menu: "41",
    titulo: "Cadastro de produto", secoes: [{ titulo: "Passo a passo", papel: "conteudo", texto: "Abra o menu." }],
  };
  const resposta = await chamar(env, "/api/contents",
    { method: "PUT", token: TOKEN, body: { contents: [guia] } });
  assert.equal(resposta.status, 200);
  const lista = await (await chamar(env, "/api/admin/sql-commands", { token: TOKEN })).json();
  assert.equal(lista.commands.length, 1, "comando sobrevive à substituição da base pública");
});
