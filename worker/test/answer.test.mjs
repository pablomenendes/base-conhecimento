import test from "node:test";
import assert from "node:assert/strict";
import { MODELO, responderComIA } from "../src/answer.js";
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
