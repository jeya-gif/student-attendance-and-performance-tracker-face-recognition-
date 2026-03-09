from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import require_admin, require_student
from app.db.connection import get_conn
from app.db.repo import (
    audit,
    create_student,
    delete_student,
    ensure_seed_data,
    get_student_by_id,
    list_students,
    update_student,
)
from app.schemas.students import StudentCreate, StudentPublic, StudentUpdate


router = APIRouter(prefix="/api/students", tags=["students"])


@router.get("/me", response_model=StudentPublic)
def get_me(payload: dict = Depends(require_student)) -> StudentPublic:
    student_id = str(payload["sub"])
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        row = get_student_by_id(conn, student_id)
        if not row:
            raise HTTPException(status_code=404, detail="Student not found")
        conn.commit()
        return StudentPublic(
            student_id=row["StudentId"],
            full_name=row["FullName"],
            department=row["Department"],
            study_year=row["StudyYear"],
            gpa=row.get("GPA"),
            risk_label=row.get("RiskLabel"),
        )
    finally:
        conn.close()


@router.get("", response_model=list[StudentPublic])
def admin_list_students(_: dict = Depends(require_admin)) -> list[StudentPublic]:
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        rows = list_students(conn)
        conn.commit()
        return [
            StudentPublic(
                student_id=r["StudentId"],
                full_name=r["FullName"],
                department=r["Department"],
                study_year=r["StudyYear"],
                gpa=r.get("GPA"),
                risk_label=r.get("RiskLabel"),
            )
            for r in rows
        ]
    finally:
        conn.close()


@router.post("", response_model=None)
def admin_create_student(body: StudentCreate, payload: dict = Depends(require_admin)) -> None:
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        exists = get_student_by_id(conn, body.student_id.strip().upper())
        if exists:
            raise HTTPException(status_code=409, detail="Student already exists")
        create_student(
            conn,
            dict(
                student_id=body.student_id.strip().upper(),
                full_name=body.full_name.strip(),
                password=body.password,
                department=body.department.strip(),
                study_year=body.study_year.strip(),
                gpa=body.gpa,
                risk_label=body.risk_label,
            ),
        )
        audit(
            conn=conn,
            actor_role="admin",
            actor_id=str(payload["sub"]),
            action="CREATE",
            entity="Students",
            entity_id=body.student_id.strip().upper(),
            detail={"student_id": body.student_id.strip().upper()},
        )
        conn.commit()
    finally:
        conn.close()


@router.put("/{student_id}", response_model=None)
def admin_update_student(student_id: str, body: StudentUpdate, payload: dict = Depends(require_admin)) -> None:
    sid = student_id.strip().upper()
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        exists = get_student_by_id(conn, sid)
        if not exists:
            raise HTTPException(status_code=404, detail="Student not found")
        update_student(
            conn,
            sid,
            dict(
                full_name=body.full_name.strip(),
                password=body.password,
                department=body.department.strip(),
                study_year=body.study_year.strip(),
                gpa=body.gpa,
                risk_label=body.risk_label,
            ),
        )
        audit(conn=conn, actor_role="admin", actor_id=str(payload["sub"]), action="UPDATE", entity="Students", entity_id=sid)
        conn.commit()
    finally:
        conn.close()


@router.delete("/{student_id}", response_model=None)
def admin_delete_student(student_id: str, payload: dict = Depends(require_admin)) -> None:
    sid = student_id.strip().upper()
    conn = get_conn()
    try:
        ensure_seed_data(conn)
        exists = get_student_by_id(conn, sid)
        if not exists:
            raise HTTPException(status_code=404, detail="Student not found")
        delete_student(conn, sid)
        audit(conn=conn, actor_role="admin", actor_id=str(payload["sub"]), action="DELETE", entity="Students", entity_id=sid)
        conn.commit()
    finally:
        conn.close()

