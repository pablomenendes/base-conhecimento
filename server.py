"""Servidor leve da Base SIG2000 com armazenamento SQLite persistente."""
from __future__ import annotations

import hmac
import json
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
    db.execute("""CREATE TABLE IF NOT EXISTS knowledge_gaps (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pergunta TEXT NOT NULL,
        pergunta_normalizada TEXT NOT NULL UNIQUE,
        ocorrencias INTEGER NOT NULL DEFAULT 1,
        criado_em TEXT NOT NULL,
        atualizado_em TEXT NOT NULL
    )""")
    return db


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
        item = dict(row)
        if not isinstance(item.get("id"), str) or not item["id"].startswith("custom-"):
            raise ValueError("id inválido")
        if item["id"] in seen_ids:
            raise ValueError("id duplicado")
        seen_ids.add(item["id"])
        if item.get("tipo") not in {"guia", "erro"} or item.get("mod") not in allowed_modules:
            raise ValueError("módulo ou tipo inválido")
        if not isinstance(item.get("titulo"), str) or not item["titulo"].strip() or len(item["titulo"]) > 140:
            raise ValueError("título inválido")
        menu = item.get("menu", "")
        if not isinstance(menu, str) or len(menu) > 12 or (menu and not menu.isdigit()):
            raise ValueError("número de menu inválido")
        html = item.get("editorHtml", "")
        if not isinstance(html, str) or len(html) > 4_000_000:
            raise ValueError("conteúdo excede o limite permitido")
        item["personalizado"] = True
        clean.append(item)
    return clean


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
            contents = [json.loads(row[0]) for row in rows]
            self.send_json(200, {"contents": contents})
            return
        if path == "/api/health":
            with connect_db() as db:
                db.execute("SELECT 1").fetchone()
            self.send_json(200, {"ok": True, "storage": "sqlite"})
            return
        if path == "/api/admin/backup":
            if not self.autorizado():
                return
            with connect_db() as db:
                contents = [json.loads(row[0]) for row in db.execute(
                    "SELECT content_json FROM knowledge_contents ORDER BY menu_number, title").fetchall()]
                modules = [{"slug": row[0], "name": row[1]} for row in db.execute(
                    "SELECT slug,name FROM knowledge_modules ORDER BY name COLLATE NOCASE").fetchall()]
            exported_at = datetime.now(timezone.utc).isoformat()
            self.send_json(200, {
                "version": 1,
                "exportedAt": exported_at,
                "contents": contents,
                "modules": modules,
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
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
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
