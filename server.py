"""Servidor leve da Base SIG2000 com armazenamento SQLite persistente."""
from __future__ import annotations

import hashlib
import hmac
import html as html_lib
import json
import re
import unicodedata
import os
import secrets
import sqlite3
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("SIG2000_DB_PATH", str(ROOT / "instance" / "sig2000-knowledge.sqlite3")))
DB_DIR = DB_PATH.parent
HOST = os.environ.get("SIG2000_HOST", "0.0.0.0" if os.environ.get("RENDER") else "127.0.0.1")
PORT = int(os.environ.get("PORT", os.environ.get("SIG2000_PORT", "8000")))
ADMIN_TOKEN_FIXO = bool(os.environ.get("SIG2000_ADMIN_TOKEN"))
ADMIN_TOKEN = os.environ.get("SIG2000_ADMIN_TOKEN") or secrets.token_urlsafe(32)
CORS_ORIGINS = {origin.strip() for origin in os.environ.get("SIG2000_CORS_ORIGIN", "").split(",") if origin.strip()}
MODULES = {"Clientes", "Compras", "Produtos", "Financeiro", "Vendas", "Gerencial", "NF-e"}
STATIC_FILES = {
    "/": ("base-conhecimento-sig2000.html", "text/html; charset=utf-8"),
    "/base-conhecimento-sig2000.html": ("base-conhecimento-sig2000.html", "text/html; charset=utf-8"),
    "/base-conhecimento-dados.js": ("base-conhecimento-dados.js", "text/javascript; charset=utf-8"),
    "/base-conhecimento-formato.js": ("base-conhecimento-formato.js", "text/javascript; charset=utf-8"),
    "/base-conhecimento-menus.js": ("base-conhecimento-menus.js", "text/javascript; charset=utf-8"),
    "/api-config.js": ("api-config.js", "text/javascript; charset=utf-8"),
    "/favicon-sig2000.png": ("favicon-sig2000.png", "image/png"),
    "/logo-sig2000-branca.webp": ("logo-sig2000-branca.webp", "image/webp"),
}


def connect_db() -> sqlite3.Connection:
    DB_DIR.mkdir(exist_ok=True, parents=True)
    db = sqlite3.connect(DB_PATH, timeout=15)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA synchronous=FULL")
    db.execute("""CREATE TABLE IF NOT EXISTS knowledge_contents (
        id TEXT PRIMARY KEY,
        module TEXT NOT NULL,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        menu_number TEXT NOT NULL DEFAULT '',
        content_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )""")
    db.execute("""CREATE TABLE IF NOT EXISTS knowledge_modules (
        slug TEXT PRIMARY KEY,
        name TEXT NOT NULL COLLATE NOCASE UNIQUE,
        created_at TEXT NOT NULL
    )""")
    # Mesma tabela de lacunas do Worker (perguntas do assistente sem fonte).
    # O assistente com IA só existe no Worker; aqui a tabela permite listar
    # as lacunas e mantém os dois bancos com o mesmo formato.
    # Comandos SQL (tela "Comandos SQL", só para quem está logado): tabela
    # separada de knowledge_contents para nunca vazar na leitura pública.
    db.execute("""CREATE TABLE IF NOT EXISTS sql_commands (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('select', 'update')),
        command_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )""")
    db.execute("""CREATE TABLE IF NOT EXISTS knowledge_gaps (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pergunta TEXT NOT NULL,
        pergunta_normalizada TEXT NOT NULL UNIQUE,
        ocorrencias INTEGER NOT NULL DEFAULT 1,
        criado_em TEXT NOT NULL,
        atualizado_em TEXT NOT NULL
    )""")
    return db


# --- Formato único v2 (espelho de base-conhecimento-formato.js) ---
# Todo registro tem o mesmo envelope; formatos antigos (a/b/c, secoes em
# pares, sint/causas, editorHtml) são convertidos na leitura e na escrita,
# sem migration no banco e sem perder texto.
SCHEMA_VERSION = 2
PAPEIS = {"conteudo", "sintoma", "causa", "solucao"}


def _texto(valor: object, limite: int) -> str:
    return valor[:limite] if isinstance(valor, str) else ""


def _plano(valor: object) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", str(valor or "").lower())
                   if unicodedata.category(c) != "Mn")


def _timestamp(valor: object) -> str:
    if not isinstance(valor, str) or not valor:
        return ""
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", valor):
        return valor
    try:
        return datetime.fromisoformat(valor.replace("Z", "+00:00")).astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
    except ValueError:
        return ""


def html_para_texto(valor: object) -> str:
    texto = re.sub(r"<(script|style)\b[^>]*>.*?</\1>", "", str(valor or ""), flags=re.I | re.S)
    texto = re.sub(r"</(p|div|h[1-6]|li|tr|blockquote|section|aside|figure)>|<br\s*/?>", "\n", texto, flags=re.I)
    texto = re.sub(r"<[^>]*>", "", texto)
    texto = html_lib.unescape(texto)
    texto = re.sub(r"[ \t]+", " ", texto)
    return re.sub(r"\n\s*\n", "\n", texto).strip()


def _papel(titulo: str, papel: object, tipo: str) -> str:
    if papel in PAPEIS:
        return str(papel)
    if tipo != "erro":
        return "conteudo"
    t = _plano(titulo)
    if "mensagem" in t or "sintoma" in t:
        return "sintoma"
    if "causa" in t:
        return "causa"
    if "como resolver" in t or "solucao" in t:
        return "solucao"
    return "conteudo"


def _secoes_do_html(html: str, tipo: str) -> list[dict]:
    partes = re.split(r"<h2\b[^>]*>(.*?)</h2>", html or "", flags=re.I | re.S)
    secoes = []
    antes = (partes[0] or "").strip()
    if antes and (html_para_texto(antes) or re.search(r"<(img|figure|table|hr)\b", antes, re.I)):
        secoes.append({"titulo": "", "papel": "conteudo", "html": antes})
    for i in range(1, len(partes), 2):
        titulo = html_para_texto(partes[i])[:120]
        corpo = (partes[i + 1] if i + 1 < len(partes) else "").strip()
        if not titulo and not html_para_texto(corpo):
            continue
        secoes.append({"titulo": titulo, "papel": _papel(titulo, "", tipo), "html": corpo})
    if not secoes and (html_para_texto(html) or re.search(r"<(img|figure|table|hr)\b", html or "", re.I)):
        secoes.append({"titulo": "", "papel": "conteudo", "html": html.strip()})
    return secoes


def _normalizar_secao(bruta: object, para_gravar: bool, tipo: str) -> dict | None:
    if isinstance(bruta, list):
        titulo, corpo_texto, corpo_html, papel = _texto(bruta[0] if bruta else "", 120), _texto(bruta[1] if len(bruta) > 1 else "", 30000), "", ""
    elif isinstance(bruta, dict):
        titulo = _texto(bruta.get("titulo"), 120)
        corpo_texto = _texto(bruta.get("texto"), 30000)
        corpo_html = _texto(bruta.get("html"), 4000000)
        papel = bruta.get("papel", "")
    else:
        return None
    if not titulo and not corpo_texto.strip() and not html_para_texto(corpo_html) \
            and not re.search(r"<(img|figure|table|hr)\b", corpo_html, re.I):
        return None
    secao: dict = {"titulo": titulo, "papel": _papel(titulo, papel, tipo)}
    if corpo_html:
        secao["html"] = corpo_html
        if not para_gravar:
            secao["texto"] = corpo_texto or html_para_texto(corpo_html)[:30000]
    else:
        secao["texto"] = corpo_texto
    return secao


def _secoes_legadas(d: dict) -> list[dict]:
    secoes = []

    def incluir(titulo: str, papel: str, valor: object) -> None:
        if isinstance(valor, str) and valor.strip():
            secoes.append({"titulo": titulo, "papel": papel, "texto": valor[:30000]})

    if d.get("tipo") == "erro":
        incluir("Mensagem ou sintoma", "sintoma", d.get("sint") or d.get("a"))
        causas = d.get("causas") if isinstance(d.get("causas"), list) and d.get("causas") else [{"t": d.get("b"), "s": d.get("c")}]
        for i, causa in enumerate(causas):
            if not isinstance(causa, dict):
                continue
            incluir(f"Possível causa {i + 1}", "causa", causa.get("t"))
            incluir("Como resolver", "solucao", causa.get("s"))
    elif isinstance(d.get("secoes"), list) and d.get("secoes"):
        for bruta in d["secoes"]:
            secao = _normalizar_secao(bruta, False, str(d.get("tipo")))
            if secao:
                secoes.append(secao)
    else:
        incluir("Antes de começar", "conteudo", d.get("antes") or d.get("a"))
        incluir("Passo a passo", "conteudo", d.get("b"))
        incluir("Observações", "conteudo", d.get("c"))
    return secoes


def _lista_textos(valor: object, limite_item: int, limite_lista: int) -> list[str]:
    itens = valor if isinstance(valor, list) else (valor.split(",") if isinstance(valor, str) else [])
    vistos, saida = set(), []
    for item in itens:
        if not isinstance(item, str):
            continue
        limpo = item.strip()[:limite_item]
        chave = _plano(limpo)
        if not limpo or chave in vistos or len(saida) >= limite_lista:
            continue
        vistos.add(chave)
        saida.append(limpo)
    return saida


def _titulo_sem_menu(titulo: str, menu: str) -> str:
    m = re.match(r"^\s*(\d+)\s*[–-]\s*(.*)$", titulo or "")
    if m and (not menu or m.group(1) == str(menu)):
        return m.group(2).strip()
    return (titulo or "").strip()


def _resumir(valor: object) -> str:
    limpo = re.sub(r"\s+", " ", str(valor or "")).strip()
    if len(limpo) <= 600:
        return limpo
    corte = limpo[:600]
    frase = corte.rfind(". ")
    if frase > 300:
        return corte[:frase + 1].strip()
    espaco = corte.rfind(" ")
    return (corte[:espaco] if espaco > 300 else corte).strip() + "…"


def normalizar_registro(entrada: object, para_gravar: bool = False) -> dict | None:
    """Converte qualquer registro (v2 ou antigo) para o schema v2."""
    if not isinstance(entrada, dict):
        return None
    d = entrada
    rid = _texto(d.get("id"), 100).strip()
    tipo = d.get("tipo")
    mod = _texto(d.get("mod"), 40).strip()
    if not rid or tipo not in {"guia", "erro"} or not mod or not isinstance(d.get("titulo"), str) or not d["titulo"].strip():
        return None
    menu_bruto = str(d.get("menu")).strip() if isinstance(d.get("menu"), (str, int)) else ""
    prefixo = re.match(r"^\s*(\d+)\s*[–-]\s*", d["titulo"])
    menu = menu_bruto if re.fullmatch(r"\d{1,12}", menu_bruto) else (prefixo.group(1) if prefixo else "")
    titulo_base = _titulo_sem_menu(d["titulo"], menu or (prefixo.group(1) if prefixo else ""))
    titulo = f"{menu} – {titulo_base}" if menu else titulo_base
    titulo = titulo[:140].strip()

    secoes_entrada = d.get("secoes") if isinstance(d.get("secoes"), list) else []
    tem_html = any(isinstance(sx, dict) and isinstance(sx.get("html"), str) and sx["html"].strip() for sx in secoes_entrada)
    editor_html = _texto(d.get("editorHtml"), 4000000)
    if tem_html or (d.get("schemaVersion") == SCHEMA_VERSION and secoes_entrada):
        secoes = [sx for sx in (_normalizar_secao(x, para_gravar, tipo) for x in secoes_entrada) if sx]
    elif editor_html and html_para_texto(editor_html):
        secoes = [sx for sx in (_normalizar_secao(x, para_gravar, tipo) for x in _secoes_do_html(editor_html, tipo)) if sx]
    else:
        secoes = _secoes_legadas(d)
    if para_gravar:
        secoes = [sx for sx in (_normalizar_secao(x, True, tipo) for x in secoes) if sx]
    else:
        for sx in secoes:
            if sx.get("html") and "texto" not in sx:
                sx["texto"] = html_para_texto(sx["html"])[:30000]

    resumo_fonte = d.get("resumo") if isinstance(d.get("resumo"), str) and d["resumo"].strip() else (
        d.get("a") or d.get("sint") or d.get("antes") or d.get("editorPlain") or
        (secoes[0].get("texto") if secoes else "") or "")
    mensagem = _texto(d.get("mensagemErro"), 500).strip()
    if not mensagem and tipo == "erro" and re.match(r"(rejei[cç][aã]o|erro)\b", titulo_base, re.I):
        mensagem = titulo_base[:500]
    links = []
    if isinstance(d.get("links"), list):
        for x in d["links"][:30]:
            if isinstance(x, dict) and isinstance(x.get("url"), str) and re.match(r"https?://", x["url"], re.I):
                links.append({"label": _texto(x.get("label"), 160) or x["url"], "url": x["url"][:2000]})
    imagem = d.get("imagem") if isinstance(d.get("imagem"), str) and d["imagem"].startswith("data:image/webp;base64,") and len(d["imagem"]) < 1200000 else ""
    video = _texto(d.get("video"), 500)
    registro = {
        "schemaVersion": SCHEMA_VERSION,
        "id": rid,
        "tipo": tipo,
        "mod": mod,
        "menu": menu,
        "titulo": titulo,
        "resumo": _resumir(resumo_fonte),
        "secoes": secoes,
        "mensagemErro": mensagem if tipo == "erro" else "",
        "tags": _lista_textos(d.get("tags"), 40, 20),
        "relacionados": [x for x in _lista_textos(d.get("relacionados"), 100, 20) if x != rid],
        "links": links,
        "imagem": imagem,
        "imagemAlt": _texto(d.get("imagemAlt"), 160),
        "video": video if re.match(r"https?://", video, re.I) else "",
        "publishedAt": _timestamp(d.get("publishedAt") or d.get("published_at")),
        "updatedAt": _timestamp(d.get("updatedAt") or d.get("updated_at")),
        "substituiId": _texto(d.get("substituiId"), 100),
        "personalizado": bool(d.get("personalizado")) or rid.startswith("custom-"),
    }
    if para_gravar:
        for campo in ("mensagemErro", "tags", "relacionados", "links", "imagem", "imagemAlt",
                      "video", "publishedAt", "updatedAt", "substituiId"):
            if registro[campo] in ("", []):
                del registro[campo]
        if not registro["personalizado"]:
            del registro["personalizado"]
    return registro


def normalizar_ou_original(bruto: object) -> object:
    """Leitura nunca apaga dado: inválido sai como está."""
    return normalizar_registro(bruto) or bruto


def clean_contents(value: object, allowed_modules: set[str]) -> list[dict]:
    if not isinstance(value, list) or len(value) > 10000:
        raise ValueError("contents deve ser uma lista com até 10.000 registros")
    if not value:
        raise ValueError("a lista de conteúdos está vazia; nada foi alterado, para proteger a base de uma exclusão acidental")
    clean = []
    seen_ids = set()
    for row in value:
        if not isinstance(row, dict):
            raise ValueError("registro inválido")
        if not isinstance(row.get("id"), str) or not row["id"].startswith("custom-") or len(row["id"]) > 100:
            raise ValueError("id inválido")
        if row["id"] in seen_ids:
            raise ValueError("id duplicado")
        seen_ids.add(row["id"])
        if row.get("tipo") not in {"guia", "erro"} or row.get("mod") not in allowed_modules:
            raise ValueError("módulo ou tipo inválido")
        if not isinstance(row.get("titulo"), str) or not row["titulo"].strip() or len(row["titulo"]) > 140:
            raise ValueError("título inválido")
        menu = row.get("menu", "")
        if not isinstance(menu, str) or len(menu) > 12 or (menu and not menu.isdigit()):
            raise ValueError("número de menu inválido")
        # Grava sempre no formato único v2, aceitando cliente antigo
        # (editorHtml) e novo (secoes), como o Worker.
        item = normalizar_registro({**row, "personalizado": True}, para_gravar=True)
        tem_conteudo = bool(item) and (
            any((sx.get("texto") or "").strip() or html_para_texto(sx.get("html")) for sx in item["secoes"])
            or item.get("imagem") or item.get("video"))
        if not item or not tem_conteudo:
            raise ValueError("conteúdo vazio ou inválido")
        if len(json.dumps(item, ensure_ascii=False)) > 1850000:
            raise ValueError("o registro excede o limite de 1,85 MB do banco; reduza ou divida as imagens")
        clean.append(item)
    return clean

# --- Comandos SQL (espelho de validarComandoSql/normalizarComandoSql) ---
COMANDOS_CONHECIDOS = {"select", "update", "delete", "insert", "drop",
                       "truncate", "alter", "create", "grant", "revoke",
                       "replace", "merge", "call", "exec", "execute"}


def _sql_estrutural(sql: object) -> str:
    texto_sql = re.sub(r"/\*[\s\S]*?\*/", " ", str(sql or ""))
    texto_sql = re.sub(r"--[^\n]*", " ", texto_sql)
    texto_sql = re.sub(r"'(?:[^']|'')*'", "''", texto_sql)
    return re.sub(r'"(?:[^"]|"")*"', '""', texto_sql)


def validar_comando_sql(entrada: object) -> tuple[list[str], list[str]]:
    erros: list[str] = []
    avisos: list[str] = []
    if not isinstance(entrada, dict):
        return ["Comando inválido."], avisos
    titulo = _texto(entrada.get("titulo"), 200).strip()
    tipo = entrada.get("tipo")
    sql = entrada.get("sql").strip() if isinstance(entrada.get("sql"), str) else ""
    if not titulo:
        erros.append("Informe o título do comando.")
    if len(titulo) > 140:
        erros.append("O título deve ter até 140 caracteres.")
    if tipo not in {"select", "update"}:
        erros.append("Escolha o tipo do comando: SELECT ou UPDATE.")
    if not sql:
        erros.append("Cole o comando SQL.")
    if len(sql) > 20000:
        erros.append("O comando SQL deve ter até 20.000 caracteres.")
    if isinstance(entrada.get("descricao"), str) and len(entrada["descricao"]) > 1000:
        erros.append("A descrição deve ter até 1.000 caracteres.")
    if sql and tipo in {"select", "update"}:
        m = re.match(r"^[a-zA-Z]+", re.sub(r"^[\s(]+", "", _sql_estrutural(sql)))
        primeira = m.group(0).lower() if m else ""
        if primeira != tipo and primeira != "with":
            if primeira in COMANDOS_CONHECIDOS:
                erros.append(f"Este SQL começa com {primeira.upper()}, mas o tipo escolhido foi "
                             f"{tipo.upper()}. Confira o tipo ou o comando antes de salvar.")
            else:
                avisos.append(f"Este SQL não começa com {tipo.upper()}. "
                              "Confira se o tipo escolhido está certo.")
        estrutural = _sql_estrutural(sql)
        if tipo == "update" and not re.search(r"\bwhere\b", estrutural, re.I):
            avisos.append("Este UPDATE não tem WHERE: ele altera todos os registros da tabela. "
                          "Confira antes de salvar e de rodar.")
        if ";" in re.sub(r";\s*$", "", estrutural):
            avisos.append("Parece haver mais de um comando aqui (ponto e vírgula no meio). "
                          "Salve um comando por vez para copiar e rodar com segurança.")
    return erros, avisos


def normalizar_comando_sql(entrada: object) -> dict | None:
    if not isinstance(entrada, dict):
        return None
    rid = _texto(entrada.get("id"), 100).strip()
    if not rid or validar_comando_sql(entrada)[0]:
        return None
    return {
        "schemaVersion": SCHEMA_VERSION,
        "id": rid,
        "titulo": _texto(entrada.get("titulo"), 140).strip(),
        "tipo": entrada.get("tipo"),
        "descricao": _texto(entrada.get("descricao"), 1000).strip(),
        "sql": entrada["sql"].strip()[:20000],
        "tags": _lista_textos(entrada.get("tags"), 40, 20),
        "createdAt": _timestamp(entrada.get("createdAt") or entrada.get("created_at")),
        "updatedAt": _timestamp(entrada.get("updatedAt") or entrada.get("updated_at")),
    }


def listar_comandos_sql(db: sqlite3.Connection) -> list[dict]:
    rows = db.execute(
        "SELECT command_json FROM sql_commands ORDER BY kind, title COLLATE NOCASE").fetchall()
    return [c for c in (normalizar_comando_sql(json.loads(row[0])) for row in rows) if c]


FALHAS_AUTH: dict[str, list[float]] = {}
LIMITE_FALHAS_AUTH = 10
JANELA_FALHAS_AUTH = 60.0


class Handler(BaseHTTPRequestHandler):
    server_version = "SIG2000Knowledge/1.0"

    def autorizado(self) -> bool:
        """Confere a senha admin e limita tentativas falhas por IP (10/min)."""
        supplied = self.headers.get("Authorization", "")
        if hmac.compare_digest(supplied, "Bearer " + ADMIN_TOKEN):
            return True
        ip = self.client_address[0] if self.client_address else "sem-ip"
        agora = time.monotonic()
        falhas = [t for t in FALHAS_AUTH.get(ip, []) if agora - t < JANELA_FALHAS_AUTH]
        falhas.append(agora)
        FALHAS_AUTH[ip] = falhas
        if len(falhas) > LIMITE_FALHAS_AUTH:
            self.send_json(429, {"error": "muitas tentativas de acesso; aguarde um minuto e tente novamente"})
        else:
            self.send_json(401, {"error": "admin authentication required"})
        return False

    def send_cors_headers(self) -> None:
        origin = self.headers.get("Origin", "")
        if origin and origin in CORS_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Vary", "Origin")

    def send_json(self, code: int, value: dict, extra_headers: dict | None = None) -> None:
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        for name, header_value in (extra_headers or {}).items():
            self.send_header(name, header_value)
        self.send_cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        if not urlparse(self.path).path.startswith("/api/"):
            self.send_json(404, {"error": "not found"})
            return
        self.send_response(204)
        self.send_cors_headers()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/modules":
            with connect_db() as db:
                rows = db.execute("SELECT slug,name FROM knowledge_modules ORDER BY name COLLATE NOCASE").fetchall()
            self.send_json(200, {"modules": [{"slug": row[0], "name": row[1]} for row in rows]})
            return
        if path == "/api/contents":
            with connect_db() as db:
                rows = db.execute("SELECT content_json FROM knowledge_contents ORDER BY menu_number, title").fetchall()
            contents = [normalizar_ou_original(json.loads(row[0])) for row in rows]
            self.send_json(200, {"contents": contents})
            return
        if path == "/api/health":
            with connect_db() as db:
                db.execute("SELECT 1").fetchone()
            self.send_json(200, {"ok": True, "storage": "sqlite"})
            return
        if path == "/api/admin/sql-commands":
            if not self.autorizado():
                return
            with connect_db() as db:
                commands = listar_comandos_sql(db)
            self.send_json(200, {"commands": commands})
            return
        if path == "/api/admin/backup":
            if not self.autorizado():
                return
            with connect_db() as db:
                contents = [normalizar_ou_original(json.loads(row[0])) for row in db.execute(
                    "SELECT content_json FROM knowledge_contents ORDER BY menu_number, title").fetchall()]
                modules = [{"slug": row[0], "name": row[1]} for row in db.execute(
                    "SELECT slug,name FROM knowledge_modules ORDER BY name COLLATE NOCASE").fetchall()]
                sql_commands = listar_comandos_sql(db)
            exported_at = datetime.now(timezone.utc).isoformat()
            self.send_json(200, {
                "version": 2,
                "exportedAt": exported_at,
                "contents": contents,
                "modules": modules,
                "sqlCommands": sql_commands,
            }, {"Content-Disposition": f'attachment; filename="base-conhecimento-backup-{exported_at[:10]}.json"'})
            return
        if path == "/api/admin/gaps":
            if not self.autorizado():
                return
            with connect_db() as db:
                rows = db.execute(
                    "SELECT pergunta,ocorrencias,criado_em,atualizado_em FROM knowledge_gaps "
                    "ORDER BY ocorrencias DESC, atualizado_em DESC LIMIT 200").fetchall()
            self.send_json(200, {"lacunas": [
                {"pergunta": row[0], "ocorrencias": row[1], "criadoEm": row[2], "atualizadoEm": row[3]}
                for row in rows
            ]})
            return
        asset = STATIC_FILES.get(path)
        if asset is None:
            self.send_json(404, {"error": "not found"})
            return
        filename, mime = asset
        data = (ROOT / filename).read_bytes()
        etag = '"' + hashlib.sha256(data).hexdigest()[:32] + '"'
        if etag in self.headers.get("If-None-Match", ""):
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", "no-cache")
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        if path not in {"/api/contents", "/api/item"}:
            self.send_json(404, {"error": "not found"})
            return
        if not self.autorizado():
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 2 or size > 50_000_000:
                raise ValueError("tamanho do envio inválido")
            payload = json.loads(self.rfile.read(size))
            with connect_db() as db:
                custom_modules = {row[0] for row in db.execute("SELECT name FROM knowledge_modules").fetchall()}
            contents = clean_contents(payload.get("contents") if isinstance(payload, dict) else None, MODULES | custom_modules)
            stamp = datetime.now(timezone.utc).isoformat()
            with connect_db() as db:
                if path == "/api/contents":
                    db.execute("DELETE FROM knowledge_contents")
                    sql = "INSERT INTO knowledge_contents(id,module,kind,title,menu_number,content_json,updated_at) VALUES(?,?,?,?,?,?,?)"
                else:
                    sql = """INSERT INTO knowledge_contents(id,module,kind,title,menu_number,content_json,updated_at)
                        VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET module=excluded.module,
                        kind=excluded.kind,title=excluded.title,menu_number=excluded.menu_number,
                        content_json=excluded.content_json,updated_at=excluded.updated_at"""
                db.executemany(sql, [(x["id"], x["mod"], x["tipo"], x["titulo"], x.get("menu", ""), json.dumps(x, ensure_ascii=False), stamp) for x in contents])
            self.send_json(200, {"ok": True, "saved": len(contents), "updatedAt": stamp})
        except (ValueError, json.JSONDecodeError, UnicodeDecodeError) as exc:
            self.send_json(400, {"error": str(exc)})

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/admin/verify":
            if self.autorizado():
                self.send_json(200, {"ok": True})
            return
        if path == "/api/admin/sql-commands":
            if not self.autorizado():
                return
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if size < 2 or size > 100_000:
                    raise ValueError("tamanho do envio inválido")
                payload = json.loads(self.rfile.read(size))
                bruto = payload.get("command") if isinstance(payload, dict) else None
                if not isinstance(bruto, dict) or not isinstance(bruto.get("id"), str) \
                        or not bruto["id"].startswith("sql-") or len(bruto["id"]) > 100:
                    raise ValueError("id inválido")
                erros, avisos = validar_comando_sql(bruto)
                if erros:
                    raise ValueError(erros[0])
                item = normalizar_comando_sql(bruto)
                if not item:
                    raise ValueError("comando inválido")
                stamp = datetime.now(timezone.utc).isoformat()
                with connect_db() as db:
                    existente = db.execute(
                        "SELECT created_at FROM sql_commands WHERE id=?", (item["id"],)).fetchone()
                    item["createdAt"] = (existente[0] if existente else item["createdAt"]) or stamp
                    item["updatedAt"] = stamp
                    db.execute(
                        """INSERT INTO sql_commands(id,title,kind,command_json,created_at,updated_at)
                           VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
                           title=excluded.title,kind=excluded.kind,
                           command_json=excluded.command_json,updated_at=excluded.updated_at""",
                        (item["id"], item["titulo"], item["tipo"],
                         json.dumps(item, ensure_ascii=False), item["createdAt"], stamp))
                self.send_json(200 if existente else 201,
                               {"ok": True, "command": item, "avisos": avisos})
            except (ValueError, json.JSONDecodeError, UnicodeDecodeError) as exc:
                self.send_json(400, {"error": str(exc)})
            return
        if path != "/api/modules":
            self.send_json(404, {"error": "not found"})
            return
        if not self.autorizado():
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 2 or size > 10_000:
                raise ValueError("tamanho do envio inválido")
            item = json.loads(self.rfile.read(size))
            if not isinstance(item, dict):
                raise ValueError("módulo inválido")
            slug, name = item.get("slug"), item.get("name")
            if not isinstance(slug, str) or not (2 <= len(slug) <= 30) or not slug.isascii() or not slug.isalnum() or slug.lower() != slug:
                raise ValueError("identificador do módulo inválido")
            if not isinstance(name, str) or not (2 <= len(name.strip()) <= 40):
                raise ValueError("o nome deve ter entre 2 e 40 caracteres")
            stamp = datetime.now(timezone.utc).isoformat()
            with connect_db() as db:
                db.execute("INSERT INTO knowledge_modules(slug,name,created_at) VALUES(?,?,?)", (slug, name.strip(), stamp))
            self.send_json(201, {"ok": True, "slug": slug, "name": name.strip(), "createdAt": stamp})
        except sqlite3.IntegrityError:
            self.send_json(409, {"error": "módulo ou nome já existe"})
        except (ValueError, json.JSONDecodeError, UnicodeDecodeError) as exc:
            self.send_json(400, {"error": str(exc)})

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path
        prefix = "/api/item/"
        if not self.autorizado():
            return
        sql_prefix = "/api/admin/sql-commands/"
        if path.startswith(sql_prefix):
            command_id = path[len(sql_prefix):]
            if not command_id.startswith("sql-") or len(command_id) > 100:
                self.send_json(400, {"error": "id inválido"})
                return
            with connect_db() as db:
                db.execute("DELETE FROM sql_commands WHERE id=?", (command_id,))
            self.send_json(200, {"ok": True})
            return
        if not path.startswith(prefix):
            self.send_json(404, {"error": "not found"})
            return
        content_id = path[len(prefix):]
        if not content_id.startswith("custom-") or len(content_id) > 100:
            self.send_json(400, {"error": "id inválido"})
            return
        with connect_db() as db:
            db.execute("DELETE FROM knowledge_contents WHERE id=?", (content_id,))
        self.send_json(200, {"ok": True})

    def log_message(self, fmt: str, *args: object) -> None:
        print("%s - %s" % (self.address_string(), fmt % args))


if __name__ == "__main__":
    with connect_db():
        pass
    print(f"Base SIG2000 disponível em http://{HOST}:{PORT}")
    if ADMIN_TOKEN_FIXO:
        print("Senha administrativa definida por SIG2000_ADMIN_TOKEN (valor não exibido).")
    else:
        print("Senha administrativa temporária desta execução: " + ADMIN_TOKEN)
        print("Defina SIG2000_ADMIN_TOKEN no ambiente para manter uma senha fixa entre reinicializações.")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
