import test from "node:test";
import assert from "node:assert/strict";
import "../../base-conhecimento-formato.js";
import "../../base-conhecimento-dados.js";
import { responderComIA } from "../src/answer.js";
import { buscarConteudos, carregarConhecimento, combinarConteudos, limparCacheConhecimento } from "../src/knowledge.js";
import worker from "../src/index.js";

const FORMATO = globalThis.SIG2000_FORMATO;

function bancoFalso({ contents = [], modules = [] } = {}) {
  const gravados = [];
  const db = {
    gravados,
    consultas: 0,
    prepare(sql) {
      let params = [];
      const stmt = {
        bind(...args) { params = args; return stmt; },
        async all() {
          db.consultas++;
          if (sql.includes("knowledge_modules")) return { results: modules };
          if (sql.includes("knowledge_contents")) return { results: contents };
          return { results: [] };
        },
        async run() { return { success: true }; },
        sql,
        get params() { return params; },
      };
      return stmt;
    },
    async batch(statements) {
      for (const stmt of statements) gravados.push({ sql: stmt.sql, params: stmt.params });
      return statements.map(() => ({ success: true }));
    },
  };
  return db;
}

const ERRO_LEGADO_BANCO = {
  id: "custom-rejeicao225", substituiId: "", tipo: "erro", mod: "NF-e", menu: "",
  titulo: "Rejeição 225: Falha no Schema XML da NF-e",
  a: "A nota é rejeitada no envio.", b: "", c: "",
  editorHtml: "<h2>Mensagem ou sintoma</h2><p>A nota é rejeitada no envio.</p>" +
    "<h2>Possível causa 1</h2><p>XML fora do schema.</p>" +
    "<h2>Como resolver</h2><p>1. Confira o cadastro e reenvie.</p>",
  editorPlain: "Mensagem ou sintoma A nota é rejeitada no envio. Possível causa 1 XML fora do schema.",
  sint: "A nota é rejeitada no envio.", causas: [{ t: "XML fora do schema.", s: "1. Confira o cadastro e reenvie." }],
  slug: "nfe", personalizado: true,
};

test("normaliza guia a/b/c e guia com seções em pares para o v2", () => {
  const abc = FORMATO.normalizarRegistro({
    id: "b1-guia", tipo: "guia", mod: "Produtos",
    titulo: "1 – Cadastro de grupo", a: "antes", b: "passos", c: "obs",
  });
  assert.equal(abc.schemaVersion, 2);
  assert.equal(abc.menu, "1");
  assert.equal(abc.resumo, "antes");
  assert.deepEqual(abc.secoes.map(s => [s.titulo, s.papel, s.texto]), [
    ["Antes de começar", "conteudo", "antes"],
    ["Passo a passo", "conteudo", "passos"],
    ["Observações", "conteudo", "obs"],
  ]);

  const pares = FORMATO.normalizarRegistro({
    id: "b41-guia", tipo: "guia", mod: "Produtos", titulo: "41 – Produtos",
    a: "resumo curto", secoes: [["Antes de começar", "texto um"], ["Se aparecer mensagem", "texto dois"]],
  });
  assert.equal(pares.resumo, "resumo curto");
  assert.deepEqual(pares.secoes.map(s => s.papel), ["conteudo", "conteudo"]);
});

test("normaliza erro com causas preservando sintoma, causa e solução", () => {
  const erro = FORMATO.normalizarRegistro({
    id: "b68-erro", tipo: "erro", mod: "Produtos", titulo: "68 – Inconsistência",
    a: "sintoma", causas: [{ t: "causa um", s: "resolve um" }, { t: "causa dois", s: "resolve dois" }],
  });
  assert.deepEqual(erro.secoes.map(s => [s.titulo, s.papel]), [
    ["Mensagem ou sintoma", "sintoma"],
    ["Possível causa 1", "causa"],
    ["Como resolver", "solucao"],
    ["Possível causa 2", "causa"],
    ["Como resolver", "solucao"],
  ]);
});

test("registro antigo do banco (editorHtml) vira v2 sem perder estrutura nem metadados", () => {
  const registro = FORMATO.normalizarRegistro(ERRO_LEGADO_BANCO);
  assert.equal(registro.schemaVersion, 2);
  assert.equal(registro.mensagemErro, "Rejeição 225: Falha no Schema XML da NF-e");
  assert.deepEqual(registro.secoes.map(s => [s.titulo, s.papel]), [
    ["Mensagem ou sintoma", "sintoma"],
    ["Possível causa 1", "causa"],
    ["Como resolver", "solucao"],
  ]);
  assert.match(registro.secoes[1].texto, /XML fora do schema/);
  assert.equal(registro.slug, undefined);
  assert.equal(registro.editorHtml, undefined);

  const gravado = FORMATO.registroParaGravar(ERRO_LEGADO_BANCO);
  assert.equal(gravado.editorPlain, undefined);
  assert.equal(gravado.a, undefined);
  assert.ok(gravado.secoes.every(s => s.html && s.texto === undefined),
    "texto derivado não é gravado junto do HTML");
  // Idempotente: normalizar o já normalizado não muda o conteúdo.
  assert.deepEqual(FORMATO.normalizarRegistro(gravado).secoes.map(s => s.titulo),
    registro.secoes.map(s => s.titulo));
});

test("registros do repositório já estão todos no formato v2", () => {
  const base = globalThis.SIG2000_BASE;
  assert.equal(base.length, 27);
  const ids = new Set(base.map(d => d.id));
  for (const d of base) {
    assert.equal(d.schemaVersion, 2, d.id);
    assert.ok(d.menu, d.id);
    assert.ok(d.titulo.startsWith(d.menu + " – "), d.id);
    assert.ok(d.resumo, d.id);
    assert.ok(Array.isArray(d.tags) && Array.isArray(d.relacionados), d.id);
    assert.ok(d.secoes.length > 0, d.id);
    for (const secao of d.secoes) {
      assert.ok(["conteudo", "sintoma", "causa", "solucao"].includes(secao.papel), d.id);
      assert.ok(secao.texto || secao.html, d.id);
    }
    for (const relacionado of d.relacionados) assert.ok(ids.has(relacionado), d.id + " -> " + relacionado);
    if (d.tipo === "erro") assert.ok(d.secoes.some(s => s.papel === "sintoma"), d.id);
  }
});

test("busca encontra erro antigo do banco pela mensagem literal colada", async () => {
  const db = bancoFalso({ contents: [{ content_json: JSON.stringify(ERRO_LEGADO_BANCO) }] });
  const { registros } = await carregarConhecimento({ DB: db });
  const achados = buscarConteudos(registros, { q: "Rejeição 225: Falha no Schema XML da NF-e", limite: 3 });
  assert.equal(achados[0]?.id, "custom-rejeicao225");
  const tutorial = registros.find(d => d.id === "custom-rejeicao225");
  assert.equal(tutorial.mensagemErro, "Rejeição 225: Falha no Schema XML da NF-e");
  assert.equal(tutorial.secoes[0].titulo, "Mensagem do sistema");
});

test("busca usa tags e metadados do registro", async () => {
  const comTag = {
    schemaVersion: 2, id: "custom-tag", tipo: "guia", mod: "Produtos", menu: "999",
    titulo: "999 – Rotina qualquer", resumo: "resumo", tags: ["zebraquimica"],
    secoes: [{ titulo: "Passo a passo", papel: "conteudo", texto: "faça assim" }],
  };
  const db = bancoFalso({ contents: [{ content_json: JSON.stringify(comTag) }] });
  const { registros } = await carregarConhecimento({ DB: db });
  assert.equal(buscarConteudos(registros, { q: "zebraquimica", limite: 3 })[0]?.id, "custom-tag");
});

test("assistente responde pela mensagem literal sem herdar assunto anterior", async () => {
  const db = bancoFalso({ contents: [{ content_json: JSON.stringify(ERRO_LEGADO_BANCO) }] });
  const env = { DB: db, WORKERS_AI_FREE_CONFIRMED: "true", AI: { run: async () => ({ response: "Confira o XML [1]." }) } };
  const historico = [
    { role: "user", content: "como mudar o valor do produto?" },
    { role: "assistant", content: "Use o menu 533 [1]." },
  ];
  const result = await responderComIA("Rejeição 225: Falha no Schema XML da NF-e", env, historico);
  assert.equal(result.status, 200);
  assert.equal(result.body.fontes[0]?.id, "custom-rejeicao225");
});

test("combinarConteudos normaliza e mantém a substituição de original", () => {
  const combinados = combinarConteudos(
    [{ id: "b1-guia", tipo: "guia", mod: "Produtos", titulo: "1 – Original", a: "x", b: "y", c: "z" }],
    [{ id: "custom-edit-b1-guia", substituiId: "b1-guia", tipo: "guia", mod: "Produtos", menu: "1",
       titulo: "Editado", editorHtml: "<h2>Passo a passo</h2><p>novo</p>", personalizado: true }],
  );
  assert.equal(combinados.length, 1);
  assert.equal(combinados[0].id, "custom-edit-b1-guia");
  assert.equal(combinados[0].titulo, "1 – Editado");
  assert.equal(combinados[0].secoes[0].titulo, "Passo a passo");
});

test("escrita aceita formato antigo e grava só o v2 no banco", async () => {
  const db = bancoFalso();
  const env = { DB: db, ADMIN_TOKEN: "segredo-de-teste" };
  const response = await worker.fetch(new Request("https://example.com/api/item", {
    method: "PUT",
    headers: { Authorization: "Bearer segredo-de-teste", "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [ERRO_LEGADO_BANCO] }),
  }), env);
  assert.equal(response.status, 200);
  assert.equal(db.gravados.length, 1);
  const gravado = JSON.parse(db.gravados[0].params[5]);
  assert.equal(gravado.schemaVersion, 2);
  assert.equal(gravado.editorHtml, undefined);
  assert.equal(gravado.mensagemErro, "Rejeição 225: Falha no Schema XML da NF-e");
  assert.deepEqual(gravado.secoes.map(s => s.papel), ["sintoma", "causa", "solucao"]);
});

test("escrita aceita v2 com metadados e recusa conteúdo vazio", async () => {
  const db = bancoFalso();
  const env = { DB: db, ADMIN_TOKEN: "segredo-de-teste" };
  const ok = await worker.fetch(new Request("https://example.com/api/item", {
    method: "PUT",
    headers: { Authorization: "Bearer segredo-de-teste", "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{
      schemaVersion: 2, id: "custom-novo", tipo: "erro", mod: "Produtos", menu: "613",
      titulo: "Nota não cancela", mensagemErro: "Documento já baixado no financeiro",
      tags: ["cancelamento"], relacionados: ["b613-guia"],
      secoes: [{ titulo: "Mensagem ou sintoma", papel: "sintoma", html: "<p>não cancela</p>" }],
    }] }),
  }), env);
  assert.equal(ok.status, 200);
  const gravado = JSON.parse(db.gravados[0].params[5]);
  assert.equal(gravado.titulo, "613 – Nota não cancela");
  assert.deepEqual(gravado.tags, ["cancelamento"]);
  assert.deepEqual(gravado.relacionados, ["b613-guia"]);

  const vazio = await worker.fetch(new Request("https://example.com/api/item", {
    method: "PUT",
    headers: { Authorization: "Bearer segredo-de-teste", "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{
      id: "custom-vazio", tipo: "guia", mod: "Produtos", titulo: "Vazio", editorHtml: "<p> </p>",
    }] }),
  }), env);
  assert.equal(vazio.status, 400);
});

test("GET /api/contents normaliza registro antigo e revalida com ETag", async () => {
  const db = bancoFalso({ contents: [{ content_json: JSON.stringify(ERRO_LEGADO_BANCO) }] });
  const env = { DB: db };
  const primeira = await worker.fetch(new Request("https://example.com/api/contents"), env);
  assert.equal(primeira.status, 200);
  const etag = primeira.headers.get("ETag");
  assert.ok(etag);
  const corpo = await primeira.json();
  assert.equal(corpo.contents[0].schemaVersion, 2);
  assert.equal(corpo.contents[0].editorHtml, undefined);

  const revalidada = await worker.fetch(new Request("https://example.com/api/contents", {
    headers: { "If-None-Match": etag },
  }), env);
  assert.equal(revalidada.status, 304);
});

test("cache da base evita reler o banco a cada pergunta", async () => {
  const db = bancoFalso();
  await carregarConhecimento({ DB: db });
  const depoisDaPrimeira = db.consultas;
  await carregarConhecimento({ DB: db });
  assert.equal(db.consultas, depoisDaPrimeira);
  limparCacheConhecimento({ DB: db });
  await carregarConhecimento({ DB: db });
  assert.ok(db.consultas > depoisDaPrimeira);
});
