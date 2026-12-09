import hashlib
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import app


class LeadValidationTest(unittest.TestCase):
    def test_valid_lead(self):
        ok, result = app.validate_lead({
            "email": " PERSONA@EMPRESA.ES ",
            "company": "Instalaciones Ejemplo",
            "role": "Responsable",
            "interest": "Aerotermia",
        })
        self.assertTrue(ok)
        self.assertEqual(result["email"], "persona@empresa.es")
        self.assertEqual(result["company"], "Instalaciones Ejemplo")

    def test_rejects_invalid_email_and_company(self):
        ok, _ = app.validate_lead({"email": "no-es-email", "company": "Empresa"})
        self.assertFalse(ok)
        ok, _ = app.validate_lead({"email": "a@b.co", "company": "x"})
        self.assertFalse(ok)

    def test_honeypot_rejected(self):
        ok, _ = app.validate_lead({"email": "a@b.co", "company": "Empresa", "website": "spam"})
        self.assertFalse(ok)

    def test_duplicate_leads_do_not_create_rows(self):
        with tempfile.TemporaryDirectory() as directory:
            db = Path(directory) / "leads.sqlite3"
            payload = {"email": "a@b.co", "company": "Empresa", "role": "", "interest": ""}
            self.assertEqual(app.save_lead(payload, db_path=db), "created")
            self.assertEqual(app.save_lead(payload, db_path=db), "duplicate")
            self.assertEqual(app.lead_count(db), 1)


class StaticFilesTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(__file__).resolve().parents[1]
        self.static = self.root / "static"

    def test_required_files_exist(self):
        for name in ["index.html", "app.html", "styles.css", "landing.js", "app.js", "manifest.webmanifest", "aviso-legal.html", "privacidad.html"]:
            self.assertTrue((self.static / name).exists(), name)

    def test_no_external_scripts_or_styles(self):
        for name in ["index.html", "app.html"]:
            html = (self.static / name).read_text(encoding="utf-8")
            self.assertNotIn("https://cdn", html)
            self.assertNotIn("<script src=\"http", html)
            self.assertNotIn("<link rel=\"stylesheet\" href=\"http", html)

    def test_truthful_limits_are_visible(self):
        html = (self.static / "index.html").read_text(encoding="utf-8")
        self.assertIn("No promete que el fabricante acepte", html)
        self.assertIn("No hay cobro automático todavía", html)

    def test_product_core_is_present(self):
        js = (self.static / "app.js").read_text(encoding="utf-8")
        for marker in ["manifest-sha256.txt", "buildZip", "validateCase", "localStorage", "crypto.subtle"]:
            self.assertIn(marker, js)

    def test_demo_zip_manifest_hashes_match_contents(self):
        zip_path = self.static / "demo-expediente.zip"
        self.assertTrue(zip_path.exists())
        with zipfile.ZipFile(zip_path) as archive:
            names = set(archive.namelist())
            self.assertIn("expediente.html", names)
            self.assertIn("datos.json", names)
            self.assertIn("manifest-sha256.txt", names)
            manifest = archive.read("manifest-sha256.txt").decode("utf-8")
            for line in manifest.strip().splitlines():
                expected_hash, name = line.split("  ", 1)
                actual_hash = hashlib.sha256(archive.read(name)).hexdigest()
                self.assertEqual(actual_hash, expected_hash, name)


if __name__ == "__main__":
    unittest.main()
