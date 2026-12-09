#!/usr/bin/env python3
"""Build a static version of GarantíaLista for GitHub Pages."""
from datetime import date
from pathlib import Path
import json
import os
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
STATIC = ROOT / "static"
OUT = ROOT / "public"

ROOT_FILES = [
    "index.html",
    "aviso-legal.html",
    "privacidad.html",
    "styles.css",
    "app.js",
    "landing.js",
    "manifest.webmanifest",
]


def root_relative(html: str) -> str:
    replacements = {
        'href="/app"': 'href="app/"',
        'href="/aviso-legal.html"': 'href="aviso-legal.html"',
        'href="/privacidad.html"': 'href="privacidad.html"',
        'href="/demo-expediente.zip"': 'href="demo-expediente.zip"',
        'href="/styles.css"': 'href="styles.css"',
        'href="/manifest.webmanifest"': 'href="manifest.webmanifest"',
        'href="/"': 'href="./"',
        'src="/landing.js"': 'src="landing.js"',
    }
    for old, new in replacements.items():
        html = html.replace(old, new)
    return html


def app_relative(html: str) -> str:
    replacements = {
        'href="/app"': 'href="./"',
        'href="/styles.css"': 'href="../styles.css"',
        'href="/manifest.webmanifest"': 'href="../manifest.webmanifest"',
        'href="/"': 'href="../"',
        'src="/app.js"': 'src="../app.js"',
    }
    for old, new in replacements.items():
        html = html.replace(old, new)
    return html


def public_config() -> dict[str, str]:
    config_path = ROOT / "public-config.json"
    file_config = {}
    if config_path.exists():
        file_config = json.loads(config_path.read_text(encoding="utf-8"))
    keys = [
        "PUBLIC_CONTACT_EMAIL",
        "PUBLIC_OPERATOR_NAME",
        "PUBLIC_OPERATOR_TAX_ID",
        "PUBLIC_OPERATOR_ADDRESS",
        "PUBLIC_OPERATOR_REGISTRY",
    ]
    config = {key: (os.environ.get(key) or str(file_config.get(key, ""))).strip() for key in keys}
    config["PUBLIC_LEGAL_DATE"] = os.environ.get("PUBLIC_LEGAL_DATE", date.today().isoformat()).strip()
    return config


def inject_config(html: str, config: dict[str, str]) -> str:
    contact = config["PUBLIC_CONTACT_EMAIL"]
    if contact:
        html = html.replace('<meta name="public-contact-email" content="">', f'<meta name="public-contact-email" content="{contact}">')
    for key, value in config.items():
        html = html.replace("{{" + key + "}}", value)
    return html


def missing_required(config: dict[str, str]) -> list[str]:
    required = [
        "PUBLIC_CONTACT_EMAIL",
        "PUBLIC_OPERATOR_NAME",
        "PUBLIC_OPERATOR_TAX_ID",
        "PUBLIC_OPERATOR_ADDRESS",
        "PUBLIC_OPERATOR_REGISTRY",
    ]
    return [key for key in required if not config[key]]


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    config = public_config()
    missing = missing_required(config)
    if missing:
        print("Missing required public legal/contact configuration: " + ", ".join(missing), file=sys.stderr)
        sys.exit(2)

    for name in ROOT_FILES:
        content = (STATIC / name).read_text(encoding="utf-8")
        if name.endswith(".html"):
            content = inject_config(root_relative(content), config)
        (OUT / name).write_text(content, encoding="utf-8")

    shutil.copy2(STATIC / "demo-expediente.zip", OUT / "demo-expediente.zip")

    app_dir = OUT / "app"
    app_dir.mkdir()
    app_html = (STATIC / "app.html").read_text(encoding="utf-8")
    (app_dir / "index.html").write_text(inject_config(app_relative(app_html), config), encoding="utf-8")

    (OUT / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Static site built in {OUT}")


if __name__ == "__main__":
    main()
