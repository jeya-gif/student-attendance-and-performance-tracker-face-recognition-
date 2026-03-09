from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import require_admin, require_student
from app.db.connection import get_conn
from app.db.repo import (
    audit,
    create_attendance,
    delete_attendance,
    ensure_seed_data,
    list_attendance,
    update_attendance,
)
from app.schemas.attendance import (
    AttendanceCreate,
    AttendanceCreateAdmin,
    AttendancePublic,
    AttendanceUpdate,
)


router = APIRouter(prefix="/api/attendance", tags=["attendance"])


@router.get("/me", response_model=list[AttendancePublic])
def student_list_me(payload: dict = Depends(require_student)) -> list[AttendancePublic]:
    student_id = str(payload["sub"])
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        rows = list_attendance(conn, student_id)
        conn.commit()
        return [
            AttendancePublic(
                attendance_id=r["AttendanceId"],
                student_id=r["StudentId"],
                date=r["AttDate"],
                status=r["Status"],
                created_by_role=r["CreatedByRole"],
                created_by_id=r["CreatedById"],
            )
            for r in rows
        ]
    finally:
        conn.close()


@router.post("/me", response_model=None)
def student_add_me(body: AttendanceCreate, payload: dict = Depends(require_student)) -> None:
    student_id = str(payload["sub"])
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        try:
            create_attendance(
                conn,
                student_id=student_id,
                date=body.date,
                status=body.status,
                created_by_role="student",
                created_by_id=student_id,
            )
        except Exception:
            # likely unique constraint
            conn.rollback()
            raise HTTPException(status_code=409, detail="Attendance already exists for that date")
        audit(
            conn=conn,
            actor_role="student",
            actor_id=student_id,
            action="CREATE",
            entity="Attendance",
            entity_id=f"{student_id}:{body.date}",
            detail={"date": body.date, "status": body.status},
        )
        conn.commit()
    finally:
        conn.close()


@router.get("", response_model=list[AttendancePublic])
def admin_list(student_id: str, _: dict = Depends(require_admin)) -> list[AttendancePublic]:
    sid = student_id.strip().upper()
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        rows = list_attendance(conn, sid)
        conn.commit()
        return [
            AttendancePublic(
                attendance_id=r["AttendanceId"],
                student_id=r["StudentId"],
                date=r["AttDate"],
                status=r["Status"],
                created_by_role=r["CreatedByRole"],
                created_by_id=r["CreatedById"],
            )
            for r in rows
        ]
    finally:
        conn.close()


@router.post("", response_model=None)
def admin_add(body: AttendanceCreateAdmin, payload: dict = Depends(require_admin)) -> None:
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        sid = body.student_id.strip().upper()
        try:
            create_attendance(
                conn,
                student_id=sid,
                date=body.date,
                status=body.status,
                created_by_role="admin",
                created_by_id=str(payload["sub"]),
            )
        except Exception:
            conn.rollback()
            raise HTTPException(status_code=409, detail="Attendance already exists for that date")
        audit(conn=conn, actor_role="admin", actor_id=str(payload["sub"]), action="CREATE", entity="Attendance", entity_id=f"{sid}:{body.date}")
        conn.commit()
    finally:
        conn.close()


@router.put("/{attendance_id}", response_model=None)
def admin_update(attendance_id: str, body: AttendanceUpdate, payload: dict = Depends(require_admin)) -> None:
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        try:
            update_attendance(conn, attendance_id, date=body.date, status=body.status)
        except Exception:
            conn.rollback()
            raise HTTPException(status_code=400, detail="Unable to update attendance")
        audit(conn=conn, actor_role="admin", actor_id=str(payload["sub"]), action="UPDATE", entity="Attendance", entity_id=attendance_id)
        conn.commit()
    finally:
        conn.close()


@router.delete("/{attendance_id}", response_model=None)
def admin_delete(attendance_id: str, payload: dict = Depends(require_admin)) -> None:
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        delete_attendance(conn, attendance_id)
        audit(conn=conn, actor_role="admin", actor_id=str(payload["sub"]), action="DELETE", entity="Attendance", entity_id=attendance_id)
        conn.commit()
    finally:
        conn.close()

