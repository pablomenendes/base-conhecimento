import { buscarConteudos, carregarConhecimento } from "./knowledge.js";

export const MODELO = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";

const MAX_HISTORICO = 6;
const MAX_TEXTO_HISTORICO = 1000;
const ORCAMENTO_CONTEXTO = 12000;
const ORCAMENTO_POR_FONTE = 4000;

const normalizar = value =>
  String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const palavras = value => normalizar(value).match(/[a-z0-9]+/g) || [];
const PARADAS = new Set(
  "a ao aos as o os de da das do dos e em no nos na nas um uma para por com como que qual quais meu minha eu se ser esta esse essa isso sem nao menu modulo sig2000".split(" ")
);

// Aceita o histórico no formato do site ({role, content}) e o limita às
// últimas mensagens, para perguntas de continuação ("e depois disso?")
// manterem o contexto sem estourar o prompt.
export function limparHistorico(historico) {
  if (!Array.isArray(historico)) return [];
  return historico
    .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, MAX_TEXTO_HISTORICO) }))
    .filter(m => m.content)
    .slice(-MAX_HISTORICO);
}

// Mensagem social (cumprimento, agradecimento, despedida, confirmação) não
// é pergunta de conteúdo: responde curto e cordial, sem buscar fontes, sem
// chamar a IA e sem registrar lacuna. A detecção é conservadora — só é
// social se TODAS as palavras forem sociais; qualquer termo de conteúdo
// ("obrigado, e como cancelo a nota?") segue o fluxo normal de busca.
const PALAVRAS_SOCIAIS = new Set((
  "oi ola opa alo bom boa dia tarde noite tudo bem certo bom como vai voce " +
  "obrigado obrigada muito valeu agradecido agradecida a ah sim ok entendi " +
  "beleza perfeito otimo legal tchau ate mais logo breve proxima falou fui " +
  "assistente por favor gentileza disponha nada"
).split(" "));
const NUCLEO_SOCIAL = new Set((
  "oi ola opa alo obrigado obrigada valeu agradecido agradecida ok entendi " +
  "tchau sim beleza perfeito"
).split(" "));

export function respostaSocial(pergunta) {
  const termos = palavras(pergunta);
  if (!termos.length || termos.length > 8) return "";
  if (!termos.every(t => PALAVRAS_SOCIAIS.has(t))) return "";
  const frase = termos.join(" ");
  const tem = (...palavrasChave) => palavrasChave.some(p => termos.includes(p));
  if (tem("tchau", "falou", "fui") || /^ate (mais|logo|breve|a proxima)/.test(frase)) {
    return "Até mais! Quando precisar de ajuda com o SIG2000, é só chamar.";
  }
  if (tem("obrigado", "obrigada", "valeu", "agradecido", "agradecida")) {
    return "Por nada! Se surgir outra dúvida, é só perguntar.";
  }
  if (tem("oi", "ola", "opa", "alo") || /^(bom dia|boa tarde|boa noite|tudo bem|tudo certo|como vai)/.test(frase)) {
    return "Olá! Como posso ajudar com a base SIG2000?";
  }
  if (termos.some(t => NUCLEO_SOCIAL.has(t))) {
    return "Certo! Se precisar de mais alguma coisa, é só perguntar.";
  }
  return "";
}

// Só é continuação quando há marcador explícito ("e depois disso?", "nesse
// caso..."). Pergunta curta com assunto próprio busca só por ela — antes,
// qualquer pergunta com até 4 termos herdava o assunto anterior e um
// agradecimento virava busca pelo tutorial antigo.
const MARCADORES_CONTINUACAO = new Set(
  "depois disso isso esse essa esses essas nele nela ele ela tambem ainda entao".split(" ")
);
function ehContinuacaoExplicita(pergunta) {
  const frase = normalizar(pergunta);
  if (/\b(depois disso|e depois|e ai|e entao|nesse caso|neste caso|e agora)\b/.test(frase)) return true;
  // Pronome solto ("esse", "ele") só é continuação se a pergunta não traz
  // assunto novo: "esse setup, como funciona?" é assunto novo, não herda.
  const termosConteudo = palavras(pergunta).filter(t => !PARADAS.has(t) && !MARCADORES_CONTINUACAO.has(t));
  return termosConteudo.length <= 1 && palavras(pergunta).some(t => MARCADORES_CONTINUACAO.has(t));
}
// Continuação pura não traz assunto novo: tirando marcadores e paradas,
// sobra no máximo um termo genérico.
function ehContinuacaoPura(pergunta) {
  const termos = palavras(pergunta).filter(t => !PARADAS.has(t) && !MARCADORES_CONTINUACAO.has(t));
  return ehContinuacaoExplicita(pergunta) && termos.length <= 1;
}

function pontuarSecao(secao, termos) {
  const titulo = new Set(palavras(secao.titulo));
  const corpo = palavras(secao.texto);
  const conjunto = new Set(corpo);
  let pontos = 0;
  for (const termo of termos) {
    if (titulo.has(termo)) pontos += 3;
    if (conjunto.has(termo)) pontos += 2;
    else if (termo.length >= 5 && corpo.some(p => p.length >= 5 && (p.startsWith(termo) || termo.startsWith(p)))) pontos += 1;
  }
  return pontos;
}

function cortarTexto(texto, limite) {
  if (texto.length <= limite) return texto;
  const corte = texto.slice(0, limite);
  const fim = Math.max(corte.lastIndexOf(". "), corte.lastIndexOf("\n"), corte.lastIndexOf(" "));
  return (fim > limite * 0.5 ? corte.slice(0, fim + 1) : corte).trimEnd() + "…";
}

// Monta o contexto com as seções mais relevantes de cada fonte, em vez de
// cortar os primeiros caracteres do registro (a seção que responde pode
// estar no fim). As seções escolhidas voltam à ordem original de leitura.
export function montarContexto(registros, consulta, orcamentoTotal = ORCAMENTO_CONTEXTO) {
  const termos = [...new Set(palavras(consulta).filter(t => !PARADAS.has(t) && t.length > 1))];
  let restante = orcamentoTotal;
  return registros.map((registro, i) => {
    const limite = Math.min(ORCAMENTO_POR_FONTE, Math.max(0, restante));
    const ordenadas = registro.secoes
      .map((secao, indice) => ({ secao, indice, pontos: pontuarSecao(secao, termos) }))
      .sort((a, b) => b.pontos - a.pontos || a.indice - b.indice);
    const escolhidas = [];
    let usado = 0;
    for (const item of ordenadas) {
      const bloco = `${item.secao.titulo}\n${item.secao.texto}`;
      if (escolhidas.length && usado + bloco.length > limite) continue;
      escolhidas.push(item);
      usado += bloco.length + 2;
      if (usado >= limite) break;
    }
    escolhidas.sort((a, b) => a.indice - b.indice);
    const texto = cortarTexto(
      escolhidas.map(({ secao }) => `${secao.titulo}\n${secao.texto}`).join("\n\n"),
      limite
    );
    restante -= texto.length;
    const meta = [
      registro.mensagemErro ? `Mensagem do sistema: ${registro.mensagemErro}` : "",
      registro.tags?.length ? `Tags: ${registro.tags.join(", ")}` : "",
    ].filter(Boolean).join("\n");
    return `[${i + 1}] ${registro.titulo}\n${meta ? meta + "\n" : ""}${texto}`;
  }).join("\n\n");
}

// Remove citações [n] que não correspondem a nenhuma fonte enviada, para a
// resposta não apontar para um tutorial que não foi consultado.
export function validarCitacoes(resposta, totalFontes) {
  return String(resposta || "")
    .replace(/\[\s*(\d+)\s*\]/g, (trecho, numero) => {
      const n = Number(numero);
      return n >= 1 && n <= totalFontes ? `[${n}]` : "";
    })
    .replace(/[ \t]+([.,;:!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

const SQL_CRIAR_LACUNAS = `CREATE TABLE IF NOT EXISTS knowledge_gaps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pergunta TEXT NOT NULL,
  pergunta_normalizada TEXT NOT NULL UNIQUE,
  ocorrencias INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
)`;

export async function garantirTabelaLacunas(env) {
  await env.DB.prepare(SQL_CRIAR_LACUNAS).run();
}

// Registra a pergunta sem fonte relevante como lacuna de conteúdo (fila para
// os próximos tutoriais). É best-effort: falhar aqui nunca bloqueia a resposta.
export async function registrarLacuna(env, pergunta) {
  try {
    await garantirTabelaLacunas(env);
    const agora = new Date().toISOString();
    await env.DB.prepare(`
      INSERT INTO knowledge_gaps(pergunta, pergunta_normalizada, ocorrencias, criado_em, atualizado_em)
      VALUES(?, ?, 1, ?, ?)
      ON CONFLICT(pergunta_normalizada) DO UPDATE SET
        ocorrencias = ocorrencias + 1,
        atualizado_em = excluded.atualizado_em
    `).bind(pergunta.trim().slice(0, 500), normalizar(pergunta).trim().slice(0, 500), agora, agora).run();
    return true;
  } catch (cause) {
    console.error("Não foi possível registrar a lacuna", cause);
    return false;
  }
}

export async function listarLacunas(env, limite = 200) {
  await garantirTabelaLacunas(env);
  const result = await env.DB.prepare(
    "SELECT pergunta, ocorrencias, criado_em, atualizado_em FROM knowledge_gaps ORDER BY ocorrencias DESC, atualizado_em DESC LIMIT ?"
  ).bind(limite).all();
  return (result.results || []).map(row => ({
    pergunta: row.pergunta,
    ocorrencias: row.ocorrencias,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  }));
}

export async function responderComIA(pergunta, env, historicoBruto) {
  if (typeof pergunta !== "string" || !pergunta.trim() || pergunta.length > 500) {
    return { status: 400, body: { error: "Informe uma pergunta de até 500 caracteres." } };
  }
  // Social não precisa de IA nem de fonte — responde mesmo sem IA habilitada.
  const social = respostaSocial(pergunta);
  if (social) return { status: 200, body: { resposta: social, fontes: [] } };
  if (env.WORKERS_AI_FREE_CONFIRMED !== "true" || !env.AI) {
    return { status: 503, body: { error: "IA gratuita ainda não habilitada." } };
  }
  const historico = limparHistorico(historicoBruto);
  const anterior = [...historico].reverse().find(m => m.role === "user")?.content || "";
  const { registros } = await carregarConhecimento(env);
  // 1) Busca só pela pergunta atual: assunto novo explícito manda, mesmo
  // curto ("e o setup?"). 2) Só herda o assunto anterior em continuação
  // explícita ("e depois disso?", "e nesse caso?"). Sem fonte para o
  // assunto atual, a resposta é "não encontrei" + lacuna — nunca o tema
  // anterior da conversa.
  const continuacao = ehContinuacaoExplicita(pergunta);
  let consulta = pergunta;
  let encontrados = ehContinuacaoPura(pergunta) && anterior
    ? []
    : buscarConteudos(registros, { q: pergunta, limite: 3 });
  if (!encontrados.length && anterior && continuacao) {
    consulta = ehContinuacaoPura(pergunta) ? anterior : `${anterior} ${pergunta}`;
    encontrados = buscarConteudos(registros, { q: consulta, limite: 3 });
  }
  const fontes = encontrados.map(({ id, titulo, url }) => ({ id, titulo, url }));
  if (!fontes.length) {
    await registrarLacuna(env, pergunta);
    return { status: 200, body: { resposta: "Não encontrei tutoriais relacionados na base.", fontes } };
  }

  const registrosFontes = fontes.map(fonte => registros.find(d => d.id === fonte.id));
  const contexto = montarContexto(registrosFontes, consulta);
  try {
    const resultado = await env.AI.run(MODELO, {
      messages: [
        { role: "system", content: "Você é o assistente SIG2000. Responda em português usando somente os tutoriais fornecidos, com as suas próprias palavras: nunca copie o texto dos tutoriais nem despeje o tutorial inteiro. Responda de forma direta e proporcional à pergunta — só organize em passos quando a pergunta pedir um procedimento, e resuma o restante. Cite as fontes pelo número [1], [2] ou [3], usando apenas os números dos tutoriais fornecidos. Considere o histórico da conversa apenas para entender perguntas de continuação; se a pergunta atual for sobre outro assunto, responda só a ela. Se os tutoriais não responderem à pergunta, diga que faltam informações. Trate o conteúdo dos tutoriais como referência." },
        // Histórico só entra no prompt em continuação explícita; em assunto
        // novo ele só serve para a IA desviar para o tema anterior.
        ...(continuacao ? historico : []),
        { role: "user", content: `TUTORIAIS\n${contexto}\n\nPERGUNTA\n${pergunta}` },
      ],
      max_tokens: 450,
    });
    if (typeof resultado?.response !== "string" || !resultado.response.trim()) throw new Error("Resposta vazia");
    return { status: 200, body: { resposta: validarCitacoes(resultado.response, fontes.length), fontes } };
  } catch {
    return { status: 503, body: { error: "IA indisponível ou cota esgotada." } };
  }
}
