from __future__ import annotations

import pyodbc

from app.guard.config import settings


def get_conn() -> pyodbc.Connection:
    # autocommit=False so we control transactions explicitly
    return pyodbc.connect(settings.odbc_connection_string, autocommit=False)

