import test from "node:test";
import assert from "node:assert/strict";
import { MODELO, responderComIA } from "../src/answer.js";
import { buscarConteudos, carregarConhecimento } from "../src/knowledge.js";
import worker from "../src/index.js";

const DB = { prepare: () => ({ all: async () => ({ results: [] }) }) };

test("não usa IA sem confirmação do plano gratuito", async () => {
  let chamadas = 0;
  const result = await responderComIA("menu 613", { DB, AI: { run: () => { chamadas++; } } });
  assert.equal(result.status, 503);
  assert.equal(chamadas, 0);
});

test("gera resposta com fontes usando apenas a IA simulada", async () => {
  let chamada;
  const env = { DB, WORKERS_AI_FREE_CONFIRMED: "true", AI: { run: async (modelo, entrada) => {
    chamada = { modelo, entrada };
    return { response: "Consulte o procedimento [1]." };
  } } };
  const result = await responderComIA("menu 613", env);
  assert.equal(result.status, 200);
  assert.equal(chamada.modelo, MODELO);
  assert.ok(chamada.entrada.max_tokens <= 450);
  assert.ok(result.body.fontes.length > 0);
  assert.ok(result.body.fontes[0].url.startsWith("https://"));
});

test("falha do modelo preserva a alternativa de busca", async () => {
  const env = { DB, WORKERS_AI_FREE_CONFIRMED: "true", AI: { run: async () => { throw Error("cota"); } } };
  const result = await responderComIA("menu 613", env);
  assert.equal(result.status, 503);
});

test("rota rejeita pergunta inválida sem chamar o modelo", async () => {
  const env = { DB, WORKERS_AI_FREE_CONFIRMED: "true", AI: { run: () => { throw Error("inesperado"); } } };
  const response = await worker.fetch(new Request("https://example.com/api/knowledge/answer", {
    method: "POST", body: JSON.stringify({ pergunta: "" }),
  }), env);
  assert.equal(response.status, 400);
});

test("busca do assistente entende sinônimos como a busca do site", async () => {
  const { registros } = await carregarConhecimento({ DB });
  assert.equal(buscarConteudos(registros, { q: "mudar valor do produto", limite: 3 })[0]?.id, "b533-guia");
  assert.equal(buscarConteudos(registros, { q: "cadastrar mercadoria nova", limite: 3 })[0]?.id, "b41-guia");
  assert.ok(buscarConteudos(registros, { q: "devolver mercadoria pro fornecedor", limite: 3 }).some(r => r.id === "b6212-guia"));
  assert.equal(buscarConteudos(registros, { q: "baixar xml da nota", limite: 3 })[0]?.id, "b66-guia");
});

test("pergunta sem conteúdo correspondente não retorna registros irrelevantes", async () => {
  const { registros } = await carregarConhecimento({ DB });
  assert.deepEqual(buscarConteudos(registros, { q: "cliente sem movimentação", limite: 3 }), []);
  assert.deepEqual(buscarConteudos(registros, { q: "estoque negativo", limite: 3 }), []);
  let chamadas = 0;
  const env = { DB, WORKERS_AI_FREE_CONFIRMED: "true", AI: { run: async () => { chamadas++; return { response: "x" }; } } };
  const result = await responderComIA("estoque negativo", env);
  assert.equal(result.status, 200);
  assert.match(result.body.resposta, /Não encontrei/);
  assert.equal(chamadas, 0);
});

test("substituição com lista vazia é recusada e não apaga a base", async () => {
  const env = { DB, ADMIN_TOKEN: "segredo-de-teste" };
  const response = await worker.fetch(new Request("https://example.com/api/contents", {
    method: "PUT",
    headers: { Authorization: "Bearer segredo-de-teste", "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [] }),
  }), env);
  assert.equal(response.status, 400);
});

test("limite de tentativas protege login e assistente", async () => {
  const limiter = { limit: async () => ({ success: false }) };
  const env = { DB, ADMIN_TOKEN: "segredo-de-teste", AUTH_RATE_LIMITER: limiter, AI_RATE_LIMITER: limiter, WORKERS_AI_FREE_CONFIRMED: "true", AI: { run: async () => ({ response: "x" }) } };
  const login = await worker.fetch(new Request("https://example.com/api/admin/verify", {
    method: "POST", headers: { Authorization: "Bearer senha-errada" },
  }), env);
  assert.equal(login.status, 429);
  const pergunta = await worker.fetch(new Request("https://example.com/api/knowledge/answer", {
    method: "POST", body: JSON.stringify({ pergunta: "menu 613" }),
  }), env);
  assert.equal(pergunta.status, 429);
});
