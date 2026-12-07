"""Restore a private, table-filtered D1 SQL export into disposable local SQLite.

Run: python scripts/recovery-drill.py /private/export.sql /tmp/restored.sqlite
The export must exclude FTS5 and shadow tables. No remote restore is performed.
"""
import hashlib
import json
import pathlib
import re
import sqlite3
import sys
import time

source = pathlib.Path(sys.argv[1])
target = pathlib.Path(sys.argv[2])
if target.exists():
    raise SystemExit("Refusing to overwrite an existing recovery database")
started = time.monotonic()
repo = pathlib.Path(__file__).resolve().parents[1]
con = sqlite3.connect(target)
con.execute("PRAGMA foreign_keys = ON")
# Rebuildable index schema must exist before exported triggers/data are restored.
foundation = (repo / "migrations/0009_legal_knowledge_base.sql").read_text()
fts = re.search(r"CREATE VIRTUAL TABLE legal_provisions_fts.*?;", foundation, re.S)
if fts is None:
    raise SystemExit("Expected FTS definition missing")
con.executescript(fts.group())
con.executescript(source.read_text())
con.execute("DELETE FROM legal_provisions_fts")
con.execute("""INSERT INTO legal_provisions_fts
    (provision_id, version_id, document_title, document_number, heading, body)
    SELECT p.id, p.version_id, d.title, COALESCE(d.document_number, ''), p.heading, p.body
    FROM legal_provisions p JOIN legal_document_versions v ON v.id = p.version_id
    JOIN legal_documents d ON d.id = v.document_id""")
con.commit()
foreign_keys = con.execute("PRAGMA foreign_key_check").fetchall()
integrity = con.execute("PRAGMA integrity_check").fetchone()[0]
counts = {name: con.execute(f'SELECT count(*) FROM "{name}"').fetchone()[0]
          for name in ["accounts", "financial_ledger_entries", "legal_documents", "legal_provisions", "legal_provisions_fts", "d1_migrations"]}
if foreign_keys or integrity != "ok" or counts["legal_provisions"] != counts["legal_provisions_fts"]:
    raise SystemExit("Recovery verification failed")
print(json.dumps({"source_sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
                  "integrity": integrity, "foreign_key_violations": len(foreign_keys),
                  "counts": counts, "local_restore_seconds": round(time.monotonic()-started, 3),
                  "scope": "real staging export restored locally; no remote Time Travel restore or RPO/RTO certification"}, indent=2))
