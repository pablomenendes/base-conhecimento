import "../../base-conhecimento-dados.js";

const SITE = "https://pablomenendes.github.io/base-conhecimento/";
const DEFAULT_MODULES = ["Clientes", "Compras", "Produtos", "Financeiro", "Vendas", "Gerencial", "NF-e"];
const STOP = new Set("a ao aos as o os de da das do dos e em no nos na nas um uma para por com como que qual quais meu minha eu se ser esta esse essa isso menu modulo sig2000".split(" "));
const normalizar = value => String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const palavras = value => normalizar(value).match(/[a-z0-9]+/g) || [];
const numero = d => String(d.menu || String(d.titulo || "").match(/^\s*(\d+)\s*[–-]/)?.[1] || "");
const raiz = t => t.length < 6 ? t : t.replace(/(amentos?|imentos?|acoes|acao|adoras?|adores?|adas?|ados?|idas?|idos?|ando|endo|indo|ar|er|ir|s)$/, "") || t;
const contem = (texto, termo) => palavras(texto).some(p => p.includes(termo) || (termo.length >= 5 && raiz(p) === raiz(termo)));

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
  const termos = [...new Set(palavras(q).filter(t => !STOP.has(t)))];
  const frase = normalizar(q).trim();
  return registros.filter(d => (!modulo || normalizar(d.modulo) === normalizar(modulo)) && (!menu || d.menu === menu))
    .map(d => {
      const titulo = normalizar(d.titulo);
      const corpo = normalizar(d.secoes.map(s => s.titulo + " " + s.texto).join(" "));
      let pontos = termos.reduce((n, t) => n + (contem(titulo, t) ? 6 : 0) + (contem(corpo, t) ? 1 : 0), 0);
      if (frase && titulo.includes(frase)) pontos += 10;
      if (d.menu && termos.includes(d.menu)) pontos += 12;
      const trecho = d.secoes.find(s => termos.some(t => contem(s.texto, t))) || d.secoes[0];
      const texto = trecho?.texto || "";
      const inicio = termos.map(t => normalizar(texto).indexOf(t)).filter(i => i >= 0).sort((a, b) => a - b)[0] || 0;
      const corte = Math.max(0, inicio - 100);
      return { d, pontos, resumo: (corte ? "…" : "") + texto.slice(corte, corte + 350) };
    })
    .filter(x => !q.trim() || x.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos || a.d.titulo.localeCompare(b.d.titulo, "pt-BR"))
    .slice(0, limite)
    .map(({ d, resumo }) => ({ id: d.id, titulo: d.titulo, modulo: d.modulo, tipo: d.tipo, menu: d.menu, resumo, url: d.url }));
}
