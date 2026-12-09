#!/usr/bin/env python3
"""GarantíaLista MVP server.

Stdlib-only web server: static product pages plus a small lead-capture API.
Data is stored in SQLite locally. No external services are required.
"""

from __future__ import annotations

import json
import os
import re
import sqlite3
import time
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "garantialista.sqlite3"

EMAIL_RE = re.compile(r"^[^@\s]{1,96}@[^@\s]{1,160}\.[^@\s]{2,24}$")
MAX_BODY = 16 * 1024


def connect(db_path: Path = DB_PATH) -> sqlite3.Connection:
    DATA_DIR.mkdir(exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS leads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            company TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT '',
            interest TEXT NOT NULL DEFAULT '',
            source TEXT NOT NULL DEFAULT 'landing',
            created_at INTEGER NOT NULL,
            user_agent TEXT NOT NULL DEFAULT '',
            UNIQUE(email, company)
        )
        """
    )
    conn.commit()
    return conn


def validate_lead(payload: dict) -> tuple[bool, dict | str]:
    if not isinstance(payload, dict):
        return False, "Formato no válido."
    if payload.get("website"):
        return False, "Solicitud rechazada."
    email = str(payload.get("email", "")).strip().lower()
    company = str(payload.get("company", "")).strip()
    role = str(payload.get("role", "")).strip()[:120]
    interest = str(payload.get("interest", "")).strip()[:1000]
    if not EMAIL_RE.match(email):
        return False, "Introduce un email válido."
    if len(company) < 2:
        return False, "Indica la empresa o nombre comercial."
    if len(company) > 160:
        return False, "El nombre de empresa es demasiado largo."
    return True, {
        "email": email,
        "company": company,
        "role": role,
        "interest": interest,
    }


def save_lead(payload: dict, user_agent: str = "", db_path: Path = DB_PATH) -> str:
    conn = connect(db_path)
    try:
        conn.execute(
            """
            INSERT INTO leads(email, company, role, interest, source, created_at, user_agent)
            VALUES (?, ?, ?, ?, 'landing', ?, ?)
            """,
            (
                payload["email"],
                payload["company"],
                payload["role"],
                payload["interest"],
                int(time.time()),
                user_agent[:300],
            ),
        )
        conn.commit()
        return "created"
    except sqlite3.IntegrityError:
        return "duplicate"
    finally:
        conn.close()


def lead_count(db_path: Path = DB_PATH) -> int:
    conn = connect(db_path)
    try:
        row = conn.execute("SELECT COUNT(*) FROM leads").fetchone()
        return int(row[0])
    finally:
        conn.close()


def public_config() -> dict[str, str]:
    path = ROOT / "public-config.json"
    file_config = {}
    if path.exists():
        file_config = json.loads(path.read_text(encoding="utf-8"))
    keys = [
        "PUBLIC_CONTACT_EMAIL",
        "PUBLIC_OPERATOR_NAME",
        "PUBLIC_OPERATOR_TAX_ID",
        "PUBLIC_OPERATOR_ADDRESS",
        "PUBLIC_OPERATOR_REGISTRY",
    ]
    config = {
        key: (os.environ.get(key) or str(file_config.get(key, "")) or "Pendiente de configuración pública").strip()
        for key in keys
    }
    config["PUBLIC_LEGAL_DATE"] = os.environ.get("PUBLIC_LEGAL_DATE", time.strftime("%Y-%m-%d"))
    return config


def inject_public_config(html: str) -> str:
    config = public_config()
    contact = config["PUBLIC_CONTACT_EMAIL"]
    if contact != "Pendiente de configuración pública":
        html = html.replace(
            '<meta name="public-contact-email" content="">',
            f'<meta name="public-contact-email" content="{contact}">',
        )
    for key, value in config.items():
        html = html.replace("{{" + key + "}}", value)
    return html


class Handler(SimpleHTTPRequestHandler):
    server_version = "GarantiaLista/0.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC), **kwargs)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; "
            "script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; "
            "form-action 'self'; frame-ancestors 'none'",
        )
        super().end_headers()

    def log_message(self, fmt, *args):  # quieter but still useful
        print("%s - %s" % (self.address_string(), fmt % args))

    def _json(self, status: int, obj: dict):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _html(self, filename: str):
        body = inject_public_config((STATIC / filename).read_text(encoding="utf-8")).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> tuple[dict | None, str | None]:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None, "Cabecera Content-Length no válida."
        if length <= 0 or length > MAX_BODY:
            return None, "Tamaño de solicitud no válido."
        try:
            return json.loads(self.rfile.read(length).decode("utf-8")), None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None, "JSON no válido."

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/health":
            self._json(200, {"ok": True, "product": "GarantíaLista", "version": "0.1.0"})
            return
        if path == "/api/lead-count":
            self._json(200, {"count": lead_count()})
            return
        if path == "/api/admin/leads":
            token = os.environ.get("ADMIN_TOKEN", "")
            auth = self.headers.get("Authorization", "")
            if not token or auth != f"Bearer {token}":
                self._json(401, {"error": "No autorizado."})
                return
            conn = connect()
            try:
                rows = conn.execute(
                    "SELECT email, company, role, interest, created_at FROM leads ORDER BY id DESC LIMIT 200"
                ).fetchall()
            finally:
                conn.close()
            self._json(
                200,
                {
                    "leads": [
                        {"email": r[0], "company": r[1], "role": r[2], "interest": r[3], "created_at": r[4]}
                        for r in rows
                    ]
                },
            )
            return
        html_routes = {
            "/": "index.html",
            "/app": "app.html",
            "/aviso-legal.html": "aviso-legal.html",
            "/privacidad.html": "privacidad.html",
        }
        if path in html_routes:
            self._html(html_routes[path])
            return
        super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if path != "/api/leads":
            self._json(404, {"error": "Ruta no encontrada."})
            return
        payload, error = self._read_json()
        if error:
            self._json(400, {"error": error})
            return
        ok, result = validate_lead(payload)
        if not ok:
            self._json(422, {"error": result})
            return
        status = save_lead(result, self.headers.get("User-Agent", ""))
        self._json(
            200 if status == "duplicate" else 201,
            {
                "ok": True,
                "status": status,
                "message": "Interés registrado. El siguiente paso es una llamada de diagnóstico de 15 minutos.",
            },
        )


def run(port: int = 8000, host: str | None = None):
    connect()
    bind_host = host if host is not None else os.environ.get("HOST", "127.0.0.1")
    server = ThreadingHTTPServer((bind_host, port), Handler)
    print(f"GarantíaLista disponible en http://{bind_host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    run(args.port)
