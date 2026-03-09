from __future__ import annotations

from pathlib import Path

from app.db.connection import get_conn


def run_migrations() -> None:
    root = Path(__file__).resolve().parents[2]  # backend/
    mig = root / "db" / "migrations" / "001_init.sql"
    sql = mig.read_text(encoding="utf-8")

    conn = get_conn()
    try:
        cur = conn.cursor()
        # Execute as one batch; SQL Server supports it for this script
        cur.execute(sql)
        conn.commit()
    finally:
        conn.close()

