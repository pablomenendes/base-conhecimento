// Formato único dos registros da base SIG2000 (schema v2).
//
// Todo registro — guia ou erro, do repositório, do banco (D1/SQLite) ou do
// navegador — tem o mesmo envelope:
//
//   {
//     schemaVersion: 2,
//     id, tipo: "guia" | "erro", mod, menu: "613",
//     titulo: "613 – Cancelamento de entrada",   // prefixo do menu incluído
//     resumo: "texto curto de abertura/sintoma", // busca e assistente
//     secoes: [{ titulo, papel, texto } | { titulo, papel, html }],
//     mensagemErro: "texto literal do sistema",  // só erros; pode ser ""
//     tags: ["cancelamento", "entrada"],
//     relacionados: ["b613-erro"],               // ids de outros registros
//     links: [{ label, url }], imagem, imagemAlt, video,
//     publishedAt, updatedAt,                    // ISO ou ""
//     substituiId, personalizado                 // registros do editor
//   }
//
// `papel` da seção: "conteudo" (guia), "sintoma", "causa" ou "solucao"
// (erro). Seção com `html` é conteúdo rico do editor; o `texto` dela é
// derivado na leitura e não é gravado, para não duplicar o payload.
//
// Comandos SQL (tela "Comandos SQL", só para quem está logado) têm
// envelope próprio e vivem em tabela separada no banco — nunca entram
// na listagem pública, na busca nem no assistente:
//   { schemaVersion: 2, id: "sql-...", titulo, tipo: "select" | "update",
//     descricao, sql, tags, createdAt, updatedAt }
//
// Registros antigos (guia a/b/c, guia com secoes em pares, erro com
// sint/causas, HTML do editor com editorHtml/editorPlain) continuam
// legíveis: normalizarRegistro converte qualquer formato anterior para o
// v2 sem perder texto. É este arquivo que site, Worker e testes usam;
// server.py tem o espelho em Python (normalizar_registro).
(function () {
  "use strict";
  var SCHEMA_VERSION = 2;
  var PAPEIS = ["conteudo", "sintoma", "causa", "solucao"];

  var texto = function (v, limite) {
    return typeof v === "string" ? v.slice(0, limite) : "";
  };
  var plano = function (v) {
    return String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };

  function limparTimestamp(value) {
    if (typeof value !== "string" || !value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    var date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  }

  function htmlParaTexto(value) {
    var entidades = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
    return String(value || "")
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section|aside|figure)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]*>/g, "")
      .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, function (match, entity) {
        if (entity[0] !== "#") return entidades[entity.toLowerCase()] != null ? entidades[entity.toLowerCase()] : match;
        var n = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
      })
      .replace(/[ \t]+/g, " ").replace(/\n\s*\n/g, "\n").trim();
  }

  function papelDaSecao(titulo, papel, tipo) {
    if (PAPEIS.indexOf(papel) >= 0) return papel;
    // Papéis de erro só são inferidos em registro de erro: um guia pode ter
    // uma seção "Se aparecer mensagem..." sem virar sintoma.
    if (tipo !== "erro") return "conteudo";
    var t = plano(titulo);
    if (/mensagem|sintoma/.test(t)) return "sintoma";
    if (/causa/.test(t)) return "causa";
    if (/como resolver|solucao/.test(t)) return "solucao";
    return "conteudo";
  }

  // Divide o HTML do editor em seções pelos <h2>, preservando a estrutura
  // que a busca e o assistente usam (antes, editar um original convertia
  // tudo para um HTML único e a estrutura se perdia).
  function secoesDoHtml(html, tipo) {
    var partes = String(html || "").split(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
    var secoes = [];
    var antes = (partes[0] || "").trim();
    if (antes && (htmlParaTexto(antes) || /<(img|figure|table|hr)\b/i.test(antes))) {
      secoes.push({ titulo: "", papel: "conteudo", html: antes });
    }
    for (var i = 1; i < partes.length; i += 2) {
      var titulo = htmlParaTexto(partes[i] || "").slice(0, 120);
      var corpo = (partes[i + 1] || "").trim();
      if (!titulo && !htmlParaTexto(corpo)) continue;
      secoes.push({ titulo: titulo, papel: papelDaSecao(titulo, "", tipo), html: corpo });
    }
    if (!secoes.length && (htmlParaTexto(html) || /<(img|figure|table|hr)\b/i.test(html))) {
      secoes.push({ titulo: "", papel: "conteudo", html: String(html).trim() });
    }
    return secoes;
  }

  function normalizarSecao(bruta, paraGravar, tipo) {
    if (!bruta || typeof bruta !== "object") return null;
    var titulo = "", papel = "", corpoTexto = "", corpoHtml = "";
    if (Array.isArray(bruta)) {
      // Formato antigo: pares [titulo, texto].
      titulo = texto(bruta[0], 120);
      corpoTexto = texto(bruta[1], 30000);
    } else {
      titulo = texto(bruta.titulo, 120);
      papel = bruta.papel;
      corpoTexto = texto(bruta.texto, 30000);
      corpoHtml = texto(bruta.html, 4000000);
    }
    if (!titulo && !corpoTexto.trim() && !htmlParaTexto(corpoHtml) &&
        !/<(img|figure|table|hr)\b/i.test(corpoHtml)) return null;
    var secao = { titulo: titulo, papel: papelDaSecao(titulo, papel, tipo) };
    if (corpoHtml) {
      secao.html = corpoHtml;
      // Texto derivado só em memória; gravado, duplicaria o conteúdo.
      if (!paraGravar) secao.texto = corpoTexto || htmlParaTexto(corpoHtml).slice(0, 30000);
    } else {
      secao.texto = corpoTexto;
    }
    return secao;
  }

  function secoesLegadas(d) {
    var secoes = [];
    var incluir = function (titulo, papel, valor) {
      if (typeof valor === "string" && valor.trim()) {
        secoes.push({ titulo: titulo, papel: papel, texto: valor.slice(0, 30000) });
      }
    };
    if (d.tipo === "erro") {
      incluir("Mensagem ou sintoma", "sintoma", d.sint || d.a);
      var causas = Array.isArray(d.causas) && d.causas.length ? d.causas : [{ t: d.b, s: d.c }];
      causas.forEach(function (causa, i) {
        if (!causa || typeof causa !== "object") return;
        incluir("Possível causa " + (i + 1), "causa", causa.t);
        incluir("Como resolver", "solucao", causa.s);
      });
    } else if (Array.isArray(d.secoes) && d.secoes.length) {
      d.secoes.forEach(function (s) {
        var secao = normalizarSecao(s, false, d.tipo);
        if (secao) secoes.push(secao);
      });
    } else {
      incluir("Antes de começar", "conteudo", d.antes || d.a);
      incluir("Passo a passo", "conteudo", d.b);
      incluir("Observações", "conteudo", d.c);
    }
    return secoes;
  }

  function listaDeTextos(valor, limiteItem, limiteLista) {
    var itens = Array.isArray(valor) ? valor : (typeof valor === "string" ? valor.split(",") : []);
    var vistos = new Set(), saida = [];
    itens.forEach(function (item) {
      if (typeof item !== "string") return;
      var limpo = item.trim().slice(0, limiteItem);
      var chave = plano(limpo);
      if (!limpo || vistos.has(chave) || saida.length >= limiteLista) return;
      vistos.add(chave);
      saida.push(limpo);
    });
    return saida;
  }

  function tituloSemMenu(titulo, menu) {
    var m = String(titulo || "").match(/^\s*(\d+)\s*[–-]\s*(.*)$/);
    if (m && (!menu || m[1] === String(menu))) return m[2].trim();
    return String(titulo || "").trim();
  }

  function resumir(valor) {
    var limpo = String(valor || "").replace(/\s+/g, " ").trim();
    if (limpo.length <= 600) return limpo;
    var corte = limpo.slice(0, 600);
    var frase = corte.lastIndexOf(". ");
    if (frase > 300) return corte.slice(0, frase + 1).trim();
    var espaco = corte.lastIndexOf(" ");
    return (espaco > 300 ? corte.slice(0, espaco) : corte).trim() + "…";
  }

  // Converte qualquer registro (v2 ou formato antigo) para o schema v2.
  // Retorna null se não houver o mínimo (id, tipo, módulo e título).
  // opcoes.paraGravar: omite campos vazios e o texto derivado das seções
  // com HTML, para o payload do banco não carregar duplicação.
  function normalizarRegistro(entrada, opcoes) {
    if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) return null;
    var paraGravar = Boolean(opcoes && opcoes.paraGravar);
    var d = entrada;
    var id = texto(d.id, 100).trim();
    var tipo = d.tipo;
    var mod = texto(d.mod, 40).trim();
    if (!id || (tipo !== "guia" && tipo !== "erro") || !mod || typeof d.titulo !== "string" || !d.titulo.trim()) {
      return null;
    }

    var menuBruto = typeof d.menu === "string" || typeof d.menu === "number" ? String(d.menu).trim() : "";
    var prefixo = d.titulo.match(/^\s*(\d+)\s*[–-]\s*/);
    var menu = /^\d{1,12}$/.test(menuBruto) ? menuBruto : (prefixo ? prefixo[1] : "");
    var tituloBase = tituloSemMenu(d.titulo, menu || (prefixo && prefixo[1]));
    var titulo = menu ? menu + " – " + tituloBase : tituloBase;
    if (titulo.length > 140) titulo = titulo.slice(0, 140).trim();

    // Corpo: v2 com HTML manda; depois o HTML do editor (formato antigo);
    // depois as seções v2 em texto; por fim os formatos legados.
    var secoes = [];
    var secoesEntrada = Array.isArray(d.secoes) ? d.secoes : [];
    var temSecaoHtml = secoesEntrada.some(function (s) {
      return s && typeof s === "object" && !Array.isArray(s) && typeof s.html === "string" && s.html.trim();
    });
    var editorHtml = typeof d.editorHtml === "string" ? d.editorHtml.slice(0, 4000000) : "";
    if (temSecaoHtml || (d.schemaVersion === SCHEMA_VERSION && secoesEntrada.length)) {
      secoes = secoesEntrada.map(function (s) { return normalizarSecao(s, paraGravar, tipo); }).filter(Boolean);
    } else if (editorHtml && htmlParaTexto(editorHtml)) {
      secoes = secoesDoHtml(editorHtml, tipo).map(function (s) { return normalizarSecao(s, paraGravar, tipo); }).filter(Boolean);
    } else if (secoesEntrada.length && tipo === "guia") {
      secoes = secoesLegadas(d);
    } else {
      secoes = secoesLegadas(d);
    }
    if (paraGravar) {
      secoes = secoes.map(function (s) { return normalizarSecao(s, true, tipo); }).filter(Boolean);
    } else {
      secoes = secoes.map(function (s) {
        if (s.html && typeof s.texto !== "string") s.texto = htmlParaTexto(s.html).slice(0, 30000);
        return s;
      });
    }

    var resumo = resumir(
      typeof d.resumo === "string" && d.resumo.trim() ? d.resumo
        : (d.a || d.sint || d.antes || d.editorPlain || (secoes[0] && (secoes[0].texto || htmlParaTexto(secoes[0].html))) || "")
    );

    var mensagemErro = texto(d.mensagemErro, 500).trim();
    // Erros antigos do banco trazem a mensagem literal no próprio título
    // (ex.: "Rejeição 225: Falha no Schema XML da NF-e"): aproveita como
    // mensagem literal para a busca achar pelo texto colado pelo usuário.
    if (!mensagemErro && tipo === "erro" && /^(rejei[cç][aã]o|erro)\b/i.test(tituloBase)) {
      mensagemErro = tituloBase.slice(0, 500);
    }

    var registro = {
      schemaVersion: SCHEMA_VERSION,
      id: id,
      tipo: tipo,
      mod: mod,
      menu: menu,
      titulo: titulo,
      resumo: resumo,
      secoes: secoes,
      mensagemErro: tipo === "erro" ? mensagemErro : "",
      tags: listaDeTextos(d.tags, 40, 20),
      relacionados: listaDeTextos(d.relacionados, 100, 20).filter(function (x) { return x !== id; }),
      links: Array.isArray(d.links)
        ? d.links.filter(function (x) { return x && typeof x.url === "string" && /^https?:\/\//i.test(x.url); })
            .slice(0, 30)
            .map(function (x) { return { label: texto(x.label, 160) || x.url, url: x.url.slice(0, 2000) }; })
        : [],
      imagem: typeof d.imagem === "string" && d.imagem.startsWith("data:image/webp;base64,") && d.imagem.length < 1200000 ? d.imagem : "",
      imagemAlt: texto(d.imagemAlt, 160),
      video: /^https?:\/\//i.test(texto(d.video, 500)) ? texto(d.video, 500) : "",
      publishedAt: limparTimestamp(d.publishedAt || d.published_at),
      updatedAt: limparTimestamp(d.updatedAt || d.updated_at),
      substituiId: texto(d.substituiId, 100),
      personalizado: Boolean(d.personalizado) || id.startsWith("custom-"),
    };

    if (paraGravar) {
      ["mensagemErro", "tags", "relacionados", "links", "imagem", "imagemAlt", "video",
       "publishedAt", "updatedAt", "substituiId"].forEach(function (campo) {
        var valor = registro[campo];
        if (valor === "" || (Array.isArray(valor) && !valor.length)) delete registro[campo];
      });
      if (!registro.personalizado) delete registro.personalizado;
    }
    return registro;
  }

  function normalizarLista(lista, opcoes) {
    if (!Array.isArray(lista)) return [];
    return lista.map(function (d) { return normalizarRegistro(d, opcoes); }).filter(Boolean);
  }

  // Texto completo pesquisável do registro (sem o HTML bruto).
  function textoDoRegistro(d) {
    var partes = [d.titulo, d.mod, d.menu, d.resumo, d.mensagemErro,
      (d.tags || []).join(" ")];
    (d.secoes || []).forEach(function (s) {
      partes.push(s.titulo, s.texto || htmlParaTexto(s.html));
    });
    (d.links || []).forEach(function (l) { partes.push(l.label); });
    if (d.imagemAlt) partes.push(d.imagemAlt);
    return partes.filter(function (p) { return typeof p === "string" && p.trim(); }).join("\n");
  }

  // --- Comandos SQL (SELECT/UPDATE) ---
  // Validação compartilhada por site, Worker e testes (server.py espelha):
  // erros bloqueiam o salvamento; avisos pedem confirmação de quem salva
  // (UPDATE sem WHERE, vários comandos de uma vez, começo inesperado).
  var COMANDOS_CONHECIDOS = ["select", "update", "delete", "insert", "drop",
    "truncate", "alter", "create", "grant", "revoke", "replace", "merge",
    "call", "exec", "execute"];

  // Remove comentários e textos entre aspas para analisar a estrutura do
  // SQL sem confundir um WHERE dentro de uma string com o WHERE de verdade.
  function sqlEstrutural(sql) {
    return String(sql || "")
      .replace(/\/\*[\s\S]*?\*\//g, " ")
      .replace(/--[^\n]*/g, " ")
      .replace(/'(?:[^']|'')*'/g, "''")
      .replace(/"(?:[^"]|"")*"/g, '""');
  }

  function primeiraPalavraSql(sql) {
    var limpo = sqlEstrutural(sql).replace(/^[\s(]+/, "");
    var m = limpo.match(/^[a-zA-Z]+/);
    return m ? m[0].toLowerCase() : "";
  }

  function validarComandoSql(entrada) {
    var erros = [], avisos = [];
    if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) {
      return { erros: ["Comando inválido."], avisos: avisos };
    }
    var titulo = texto(entrada.titulo, 200).trim();
    var tipo = entrada.tipo;
    var sql = typeof entrada.sql === "string" ? entrada.sql.trim() : "";
    if (!titulo) erros.push("Informe o título do comando.");
    if (titulo.length > 140) erros.push("O título deve ter até 140 caracteres.");
    if (tipo !== "select" && tipo !== "update") erros.push("Escolha o tipo do comando: SELECT ou UPDATE.");
    if (!sql) erros.push("Cole o comando SQL.");
    if (sql.length > 20000) erros.push("O comando SQL deve ter até 20.000 caracteres.");
    if (typeof entrada.descricao === "string" && entrada.descricao.length > 1000) {
      erros.push("A descrição deve ter até 1.000 caracteres.");
    }
    if (sql && (tipo === "select" || tipo === "update")) {
      var primeira = primeiraPalavraSql(sql);
      var esperado = tipo;
      // WITH ... SELECT/UPDATE é forma legítima dos dois tipos.
      if (primeira !== esperado && primeira !== "with") {
        if (COMANDOS_CONHECIDOS.indexOf(primeira) >= 0) {
          erros.push("Este SQL começa com " + primeira.toUpperCase() +
            ", mas o tipo escolhido foi " + esperado.toUpperCase() +
            ". Confira o tipo ou o comando antes de salvar.");
        } else {
          avisos.push("Este SQL não começa com " + esperado.toUpperCase() +
            ". Confira se o tipo escolhido está certo.");
        }
      }
      var estrutural = sqlEstrutural(sql);
      if (tipo === "update" && !/\bwhere\b/i.test(estrutural)) {
        avisos.push("Este UPDATE não tem WHERE: ele altera todos os registros da tabela. " +
          "Confira antes de salvar e de rodar.");
      }
      var semFim = estrutural.replace(/;\s*$/, "");
      if (semFim.indexOf(";") >= 0) {
        avisos.push("Parece haver mais de um comando aqui (ponto e vírgula no meio). " +
          "Salve um comando por vez para copiar e rodar com segurança.");
      }
    }
    return { erros: erros, avisos: avisos };
  }

  function normalizarComandoSql(entrada) {
    if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) return null;
    var id = texto(entrada.id, 100).trim();
    if (!id || validarComandoSql(entrada).erros.length) return null;
    return {
      schemaVersion: SCHEMA_VERSION,
      id: id,
      titulo: texto(entrada.titulo, 140).trim(),
      tipo: entrada.tipo,
      descricao: texto(entrada.descricao, 1000).trim(),
      sql: entrada.sql.trim().slice(0, 20000),
      tags: listaDeTextos(entrada.tags, 40, 20),
      createdAt: limparTimestamp(entrada.createdAt || entrada.created_at),
      updatedAt: limparTimestamp(entrada.updatedAt || entrada.updated_at),
    };
  }


  globalThis.SIG2000_FORMATO = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    normalizarRegistro: normalizarRegistro,
    normalizarLista: normalizarLista,
    registroParaGravar: function (d) { return normalizarRegistro(d, { paraGravar: true }); },
    secoesDoHtml: secoesDoHtml,
    htmlParaTexto: htmlParaTexto,
    tituloSemMenu: tituloSemMenu,
    textoDoRegistro: textoDoRegistro,
    validarComandoSql: validarComandoSql,
    normalizarComandoSql: normalizarComandoSql,
  };
})();
