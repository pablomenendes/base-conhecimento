// Busca da base de conhecimento usada pela API e pelo assistente.
// Publicação: push na main em worker/** dispara o workflow "Publicar API e MCP".
import "../../base-conhecimento-formato.js";
import "../../base-conhecimento-dados.js";

const FORMATO = globalThis.SIG2000_FORMATO;

const SITE = "https://pablomenendes.github.io/base-conhecimento/";
const DEFAULT_MODULES = ["Clientes", "Compras", "Produtos", "Financeiro", "Vendas", "Gerencial", "NF-e"];
// Inclui verbos genéricos de pergunta ("funciona", "serve", "significa"):
// sozinhos eles casam com qualquer conteúdo e faziam pergunta sobre assunto
// sem guia ("como funciona o setup?") retornar registro irrelevante.
const STOP = new Set("a ao aos as o os de da das do dos e em no nos na nas um uma para por com como que qual quais meu minha eu se ser esta esse essa isso sem nao menu modulo sig2000 funciona funcionam funcionamento serve servem significa fazer faz fala fale sobre".split(" "));
// Mesmos grupos de sinônimos da busca local do site, para o assistente
// encontrar o mesmo que a busca da página inicial encontra.
const GRUPOS_BUSCA = [
  ["preco", "valor", "valores", "custo", "custos"],
  ["produto", "produtos", "mercadoria", "mercadorias", "item", "itens"],
  ["nota", "nfe", "nf", "fiscal", "fiscais"],
  ["erro", "erros", "falha", "falhas", "problema", "problemas", "mensagem", "mensagens"],
  ["cancelar", "cancela", "cancelei", "cancelado", "cancelada", "cancelamento", "estornar", "estorno", "desfazer"],
  ["alterar", "alteracao", "alteracoes", "mudar", "mudanca", "editar", "edicao", "atualizar", "atualizacao"],
  ["cadastrar", "cadastro", "cadastramento", "incluir", "inclusao", "criar", "novo", "nova"],
  ["acessar", "acesso", "abrir", "entrar", "localizar", "encontrar", "buscar", "procurar"],
  ["compra", "compras", "entrada", "entradas", "receber", "recebimento"],
  ["venda", "vendas", "saida", "saidas", "faturar", "faturamento"],
  ["devolucao", "devolver", "devolvida", "devolvido", "devolucoes"],
  ["download", "baixar", "exportar"],
];
const SINONIMOS = new Map();
for (const grupo of GRUPOS_BUSCA) for (const termo of grupo) SINONIMOS.set(termo, grupo);
const normalizar = value => String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const palavras = value => normalizar(value).match(/[a-z0-9]+/g) || [];
const numero = d => String(d.menu || "");
const raiz = t => {
  let x = t;
  for (const sufixo of ["amentos", "imentos", "amento", "imento", "acoes", "icoes", "acao", "icao", "ando", "endo", "indo", "ados", "idos", "adas", "idas", "ado", "ido", "ada", "ida", "aram", "eram", "iram", "ou", "ei", "ar", "er", "ir", "es", "s"]) {
    if (x.length - sufixo.length >= 4 && x.endsWith(sufixo)) { x = x.slice(0, -sufixo.length); break; }
  }
  return x;
};
const canonico = t => {
  const grupo = SINONIMOS.get(t) || SINONIMOS.get(raiz(t));
  return grupo ? grupo[0] : raiz(t);
};
const equivalentes = t => {
  const grupo = SINONIMOS.get(t) || SINONIMOS.get(raiz(t)) || [t];
  return new Set([...grupo, ...grupo.map(raiz), t, raiz(t)]);
};
const contemTermo = (campo, eq) => campo.some(p => {
  const r = raiz(p);
  return eq.has(p) || eq.has(r) || [...eq].some(x => x.length >= 5 && p.length >= 5 && (p.startsWith(x) || x.startsWith(p)));
});

export function combinarConteudos(originais, cadastrados) {
  const porId = new Map();
  for (const bruto of [...originais, ...cadastrados]) {
    // Qualquer formato anterior (a/b/c, secoes em pares, sint/causas,
    // editorHtml) é convertido para o schema v2 na leitura; o banco não
    // precisa de migration e nenhum registro antigo some ou quebra.
    const item = FORMATO.normalizarRegistro(bruto);
    if (item) porId.set(item.id, item);
  }
  const substituidos = new Set([...porId.values()].map(d => d.substituiId).filter(Boolean));
  return [...porId.values()].filter(d => !substituidos.has(d.id));
}

function apresentar(d, site = SITE) {
  const partes = [];
  const incluir = (titulo, texto) => {
    if (typeof texto === "string" && texto.trim()) partes.push({ titulo, texto: texto.trim() });
  };
  // A mensagem literal do sistema é o texto que o usuário cola na busca:
  // entra como primeira seção para busca, assistente e MCP a enxergarem.
  if (d.mensagemErro && !d.secoes.some(s => (s.texto || "").includes(d.mensagemErro))) {
    incluir("Mensagem do sistema", d.mensagemErro);
  }
  for (const secao of d.secoes) {
    incluir(secao.titulo || "Conteúdo", secao.texto || FORMATO.htmlParaTexto(secao.html));
  }
  return {
    id: d.id, titulo: d.titulo, modulo: d.mod || "", tipo: d.tipo || "",
    menu: numero(d), resumo: d.resumo || "", secoes: partes,
    mensagemErro: d.mensagemErro || "", tags: d.tags || [],
    relacionados: d.relacionados || [],
    publicadoEm: d.publishedAt || "", atualizadoEm: d.updatedAt || "",
    links: d.links || [],
    video: d.video || "",
    url: site.replace(/\/?$/, "/") + "#r-" + encodeURIComponent(d.id),
  };
}

// Cache curto da base montada: sem ele, cada pergunta do assistente relia
// o D1 inteiro e remontava todos os registros. A chave é o objeto do
// banco; escrita pela API limpa o cache do mesmo isolate.
const cacheConhecimento = new WeakMap();
const CACHE_MS = 30_000;
export function limparCacheConhecimento(env) {
  if (env?.DB) cacheConhecimento.delete(env.DB);
}

export async function carregarConhecimento(env) {
  const emCache = env.DB ? cacheConhecimento.get(env.DB) : null;
  if (emCache && Date.now() - emCache.quando < CACHE_MS) return emCache.valor;
  const [contents, modules] = await Promise.all([
    env.DB.prepare("SELECT content_json FROM knowledge_contents ORDER BY menu_number, title").all(),
    env.DB.prepare("SELECT slug, name FROM knowledge_modules ORDER BY name COLLATE NOCASE").all(),
  ]);
  const cadastrados = (contents.results || []).map(row => JSON.parse(row.content_json));
  const registros = combinarConteudos(globalThis.SIG2000_BASE || [], cadastrados)
    .map(d => apresentar(d, env.SITE_BASE || SITE));
  const nomes = new Set([...DEFAULT_MODULES, ...(modules.results || []).map(m => m.name), ...registros.map(d => d.modulo)].filter(Boolean));
  const valor = { registros, modulos: [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")) };
  if (env.DB) cacheConhecimento.set(env.DB, { quando: Date.now(), valor });
  return valor;
}

// Campos de busca pré-calculados por registro (os registros vêm do cache,
// então o índice sobrevive entre perguntas no mesmo isolate).
const indicesBusca = new WeakMap();
function indice(d) {
  let idx = indicesBusca.get(d);
  if (idx) return idx;
  const corpoTexto = d.secoes.map(s => s.titulo + " " + s.texto).join(" ");
  idx = {
    titulo: palavras(d.titulo),
    tituloNormalizado: normalizar(d.titulo),
    modulo: palavras(d.modulo),
    corpo: palavras(corpoTexto),
    corpoNormalizado: normalizar(corpoTexto),
    tags: palavras((d.tags || []).join(" ")),
    mensagem: palavras(d.mensagemErro || ""),
    mensagemNormalizada: normalizar(d.mensagemErro || ""),
    abertura: palavras(d.resumo || d.secoes[0]?.texto || ""),
  };
  indicesBusca.set(d, idx);
  return idx;
}

export function buscarConteudos(registros, { q = "", modulo = "", menu = "", limite = 10 } = {}) {
  if (typeof q !== "string" || q.length > 500 || typeof modulo !== "string" || modulo.length > 40 ||
      typeof menu !== "string" || (menu && !/^\d{1,12}$/.test(menu)) ||
      !Number.isInteger(limite) || limite < 1 || limite > 20) throw new Error("Parâmetros de busca inválidos.");
  if (!q.trim() && !modulo.trim() && !menu) throw new Error("Informe uma busca, módulo ou menu.");
  const originais = [...new Set(palavras(q).filter(t => !STOP.has(t) && (t.length > 1 || /^\d+$/.test(t))))];
  const termos = [...new Set(originais.map(canonico))];
  const frase = normalizar(q).trim();
  return registros.filter(d => (!modulo || normalizar(d.modulo) === normalizar(modulo)) && (!menu || d.menu === menu))
    .map(d => {
      const idx = indice(d);
      let pontos = 0, cobertos = 0, noTituloOuMenu = 0;
      for (const termo of termos) {
        const eq = equivalentes(termo);
        const noMenu = Boolean(d.menu) && eq.has(d.menu);
        const noTitulo = contemTermo(idx.titulo, eq);
        const noMensagem = idx.mensagem.length > 0 && contemTermo(idx.mensagem, eq);
        const naTag = idx.tags.length > 0 && contemTermo(idx.tags, eq);
        const noModulo = contemTermo(idx.modulo, eq);
        const noCorpo = contemTermo(idx.corpo, eq);
        if (noMenu || noTitulo || noMensagem || naTag || noModulo || noCorpo) cobertos++;
        if (noMenu || noTitulo || noMensagem || naTag) noTituloOuMenu++;
        if (noMenu) pontos += 18;
        // Mensagem literal e tags são os sinais mais fortes depois do menu:
        // é o texto exato que a pessoa cola do sistema.
        if (noMensagem) pontos += 16;
        if (noTitulo) pontos += 12;
        if (naTag) pontos += 10;
        if (noModulo) pontos += 3;
        if (noCorpo) pontos += 2;
      }
      // Termo exato da pergunta na abertura do conteúdo é sinal forte
      // de que é esse o registro procurado (ex.: "valor" no guia 533).
      pontos += originais.filter(t => idx.abertura.includes(t)).length * 3;
      // Pergunta de procedimento prefere guia; erro só sobe quando a
      // pergunta fala de erro/falha/mensagem.
      if (d.tipo === "erro" && !termos.includes("erro")) pontos -= 6;
      if (termos.length && cobertos === termos.length) pontos += Math.min(termos.length * 3, 12);
      else pontos -= (termos.length - cobertos) * 2;
      if (frase.length > 3 && idx.mensagemNormalizada.includes(frase)) pontos += 30;
      else if (frase.length > 3 && idx.tituloNormalizado.includes(frase)) pontos += 18;
      else if (frase.length > 3 && idx.corpoNormalizado.includes(frase)) pontos += 6;
      const trecho = d.secoes.find(s => termos.some(t => contemTermo(palavras(s.texto), equivalentes(t)))) || d.secoes[0];
      const texto = trecho?.texto || "";
      const inicio = termos.map(t => normalizar(texto).indexOf(t)).filter(x => x >= 0).sort((a, b) => a - b)[0] || 0;
      const corte = Math.max(0, inicio - 100);
      return { d, pontos, cobertos, noTituloOuMenu, resumo: (corte ? "…" : "") + texto.slice(corte, corte + 350) };
    })
    // Relevância mínima: sem isso, pergunta sem conteúdo correspondente
    // retornava registros irrelevantes em vez de "não encontrei".
    .filter(x => !q.trim() || (x.pontos >= 8 && x.cobertos >= Math.ceil(termos.length / 2) && x.noTituloOuMenu > 0))
    .sort((a, b) => b.pontos - a.pontos || a.d.titulo.localeCompare(b.d.titulo, "pt-BR"))
    .slice(0, limite)
    .map(({ d, resumo }) => ({ id: d.id, titulo: d.titulo, modulo: d.modulo, tipo: d.tipo, menu: d.menu, resumo, url: d.url }));
}
