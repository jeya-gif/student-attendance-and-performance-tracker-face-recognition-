from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.guard.security import create_access_token
from app.db.connection import get_conn
from app.db.repo import audit, ensure_seed_data, verify_admin_login, verify_student_login
from app.schemas.auth import AdminLoginRequest, LoginResponse, StudentLoginRequest


router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/student/login", response_model=LoginResponse)
def student_login(body: StudentLoginRequest) -> LoginResponse:
    student_id = body.student_id.strip().upper()
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        ok = verify_student_login(conn, student_id, body.password)
        if not ok:
            audit(conn=conn, actor_role="student", actor_id=student_id, action="LOGIN_FAIL", entity="Students", entity_id=student_id)
            conn.commit()
            raise HTTPException(status_code=401, detail="Invalid credentials")
        audit(conn=conn, actor_role="student", actor_id=student_id, action="LOGIN", entity="Students", entity_id=student_id)
        conn.commit()
        return LoginResponse(access_token=create_access_token(sub=student_id, role="student"))
    finally:
        conn.close()


@router.post("/admin/login", response_model=LoginResponse)
def admin_login(body: AdminLoginRequest) -> LoginResponse:
    admin_id = body.admin_id.strip().upper()
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        ok = verify_admin_login(conn, admin_id, body.password)
        if not ok:
            audit(conn=conn, actor_role="admin", actor_id=admin_id, action="LOGIN_FAIL", entity="AdminUsers", entity_id=admin_id)
            conn.commit()
            raise HTTPException(status_code=401, detail="Invalid credentials")
        audit(conn=conn, actor_role="admin", actor_id=admin_id, action="LOGIN", entity="AdminUsers", entity_id=admin_id)
        conn.commit()
        return LoginResponse(access_token=create_access_token(sub=admin_id, role="admin"))
    finally:
        conn.close()

