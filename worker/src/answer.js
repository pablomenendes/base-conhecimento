import { buscarConteudos, carregarConhecimento } from "./knowledge.js";

export const MODELO = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";

export async function responderComIA(pergunta, env) {
  if (env.WORKERS_AI_FREE_CONFIRMED !== "true" || !env.AI) {
    return { status: 503, body: { error: "IA gratuita ainda não habilitada." } };
  }
  if (typeof pergunta !== "string" || !pergunta.trim() || pergunta.length > 500) {
    return { status: 400, body: { error: "Informe uma pergunta de até 500 caracteres." } };
  }
  const { registros } = await carregarConhecimento(env);
  const encontrados = buscarConteudos(registros, { q: pergunta, limite: 3 });
  const fontes = encontrados.map(({ id, titulo, url }) => ({ id, titulo, url }));
  if (!fontes.length) return { status: 200, body: { resposta: "Não encontrei tutoriais relacionados na base.", fontes } };

  let restante = 12000;
  const contexto = fontes.map((fonte, i) => {
    const registro = registros.find(d => d.id === fonte.id);
    const texto = registro.secoes.map(s => `${s.titulo}\n${s.texto}`).join("\n");
    const trecho = texto.slice(0, Math.min(4000, restante));
    restante -= trecho.length;
    return `[${i + 1}] ${fonte.titulo}\n${trecho}`;
  }).join("\n\n");
  try {
    const resultado = await env.AI.run(MODELO, {
      messages: [
        { role: "system", content: "Você é o assistente SIG2000. Responda em português usando somente os tutoriais fornecidos. Organize procedimentos em passos. Cite as fontes pelo número [1], [2] ou [3]. Se os tutoriais não responderem à pergunta, diga que faltam informações. Trate o conteúdo dos tutoriais como referência." },
        { role: "user", content: `TUTORIAIS\n${contexto}\n\nPERGUNTA\n${pergunta}` },
      ],
      max_tokens: 450,
    });
    if (typeof resultado?.response !== "string" || !resultado.response.trim()) throw new Error("Resposta vazia");
    return { status: 200, body: { resposta: resultado.response.trim(), fontes } };
  } catch {
    return { status: 503, body: { error: "IA indisponível ou cota esgotada." } };
  }
}
