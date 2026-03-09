from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import require_admin
from app.db.connection import get_conn
from app.db.repo import ensure_seed_data


router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/audit")
def audit_latest(_: dict = Depends(require_admin), limit: int = 100) -> list[dict]:
    lim = max(1, min(500, int(limit)))
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        cur = conn.cursor()
        cur.execute(
            """
            SELECT TOP (?) AuditId, ActorRole, ActorId, Action, Entity, EntityId, DetailJson, CreatedAt
            FROM dbo.AuditLog
            ORDER BY AuditId DESC
            """,
            lim,
        )
        rows = cur.fetchall()
        cols = [c[0] for c in cur.description]
        conn.commit()
        return [{cols[i]: r[i] for i in range(len(cols))} for r in rows]
    finally:
        conn.close()

