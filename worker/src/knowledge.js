// Busca da base de conhecimento usada pela API e pelo assistente.
// Publicação: push na main em worker/** dispara o workflow "Publicar API e MCP".
import "../../base-conhecimento-dados.js";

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
const numero = d => String(d.menu || String(d.titulo || "").match(/^\s*(\d+)\s*[–-]/)?.[1] || "");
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

function htmlTexto(value) {
  const entidades = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return String(value || "")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (match, entity) => {
      if (entity[0] !== "#") return entidades[entity.toLowerCase()] ?? match;
      const n = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
    })
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n/g, "\n").trim();
}

export function combinarConteudos(originais, cadastrados) {
  const porId = new Map();
  for (const item of [...originais, ...cadastrados]) {
    if (item && typeof item.id === "string" && typeof item.titulo === "string") porId.set(item.id, item);
  }
  const substituidos = new Set([...porId.values()].map(d => d.substituiId).filter(Boolean));
  return [...porId.values()].filter(d => !substituidos.has(d.id));
}

function apresentar(d, site = SITE) {
  const partes = [];
  const incluir = (titulo, texto) => {
    if (typeof texto === "string" && texto.trim()) partes.push({ titulo, texto: texto.trim() });
  };
  if (d.editorHtml) {
    incluir("Conteúdo", htmlTexto(d.editorHtml));
  } else if (d.tipo === "erro") {
    incluir("Mensagem ou sintoma", d.sint || d.a);
    const causas = Array.isArray(d.causas) ? d.causas : [{ t: d.b, s: d.c }];
    causas.forEach((c, i) => {
      incluir("Possível causa " + (i + 1), c?.t);
      incluir("Como resolver", c?.s);
    });
  } else if (Array.isArray(d.secoes)) {
    d.secoes.forEach(s => { if (Array.isArray(s)) incluir(String(s[0] || "Seção"), s[1]); });
  } else {
    incluir("Antes de começar", d.antes || d.a);
    incluir("Passo a passo", d.b);
    incluir("Observações", d.c);
  }
  return {
    id: d.id, titulo: d.titulo, modulo: d.mod || "", tipo: d.tipo || "",
    menu: numero(d), secoes: partes,
    links: Array.isArray(d.links) ? d.links.filter(l => typeof l?.url === "string" && /^https?:\/\//i.test(l.url)).map(l => ({ label: l.label || l.url, url: l.url })) : [],
    video: typeof d.video === "string" && /^https?:\/\//i.test(d.video) ? d.video : "",
    url: site.replace(/\/?$/, "/") + "#r-" + encodeURIComponent(d.id),
  };
}

export async function carregarConhecimento(env) {
  const [contents, modules] = await Promise.all([
    env.DB.prepare("SELECT content_json FROM knowledge_contents ORDER BY menu_number, title").all(),
    env.DB.prepare("SELECT slug, name FROM knowledge_modules ORDER BY name COLLATE NOCASE").all(),
  ]);
  const cadastrados = (contents.results || []).map(row => JSON.parse(row.content_json));
  const registros = combinarConteudos(globalThis.SIG2000_BASE || [], cadastrados)
    .map(d => apresentar(d, env.SITE_BASE || SITE));
  const nomes = new Set([...DEFAULT_MODULES, ...(modules.results || []).map(m => m.name), ...registros.map(d => d.modulo)].filter(Boolean));
  return { registros, modulos: [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")) };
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
      const titulo = palavras(d.titulo);
      const moduloPalavras = palavras(d.modulo);
      const corpoTexto = d.secoes.map(s => s.titulo + " " + s.texto).join(" ");
      const corpo = palavras(corpoTexto);
      let pontos = 0, cobertos = 0, noTituloOuMenu = 0;
      for (const termo of termos) {
        const eq = equivalentes(termo);
        const noMenu = Boolean(d.menu) && eq.has(d.menu);
        const noTitulo = contemTermo(titulo, eq);
        const noModulo = contemTermo(moduloPalavras, eq);
        const noCorpo = contemTermo(corpo, eq);
        if (noMenu || noTitulo || noModulo || noCorpo) cobertos++;
        if (noMenu || noTitulo) noTituloOuMenu++;
        if (noMenu) pontos += 18;
        if (noTitulo) pontos += 12;
        if (noModulo) pontos += 3;
        if (noCorpo) pontos += 2;
      }
      // Termo exato da pergunta na abertura do conteúdo é sinal forte
      // de que é esse o registro procurado (ex.: "valor" no guia 533).
      const abertura = palavras(d.secoes[0]?.texto || "");
      pontos += originais.filter(t => abertura.includes(t)).length * 3;
      // Pergunta de procedimento prefere guia; erro só sobe quando a
      // pergunta fala de erro/falha/mensagem.
      if (d.tipo === "erro" && !termos.includes("erro")) pontos -= 6;
      if (termos.length && cobertos === termos.length) pontos += Math.min(termos.length * 3, 12);
      else pontos -= (termos.length - cobertos) * 2;
      if (frase.length > 3 && normalizar(d.titulo).includes(frase)) pontos += 18;
      else if (frase.length > 3 && normalizar(corpoTexto).includes(frase)) pontos += 6;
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
