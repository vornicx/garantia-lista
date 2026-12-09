#!/usr/bin/env python3
"""Build a static version of GarantíaLista for GitHub Pages."""
from pathlib import Path
import os
import shutil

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
    return {
        "PUBLIC_CONTACT_EMAIL": os.environ.get("PUBLIC_CONTACT_EMAIL", "").strip(),
        "PUBLIC_OPERATOR_NAME": os.environ.get("PUBLIC_OPERATOR_NAME", "").strip(),
    }


def inject_config(html: str, config: dict[str, str]) -> str:
    contact = config["PUBLIC_CONTACT_EMAIL"]
    operator = config["PUBLIC_OPERATOR_NAME"]
    if contact:
        html = html.replace('<meta name="public-contact-email" content="">', f'<meta name="public-contact-email" content="{contact}">')
        html = html.replace("[contacto comercial pendiente]", contact)
        html = html.replace("[email de contacto]", contact)
    if operator:
        html = html.replace("[titular pendiente]", operator)
        html = html.replace("[titular]", operator)
    return html


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    config = public_config()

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
