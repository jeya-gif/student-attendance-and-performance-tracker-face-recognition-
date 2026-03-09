from __future__ import annotations

import json
from typing import Any

import pyodbc

from app.guard.security import hash_password, verify_password


def _row_to_dict(cur: pyodbc.Cursor, row: pyodbc.Row) -> dict[str, Any]:
    cols = [c[0] for c in cur.description]
    return {cols[i]: row[i] for i in range(len(cols))}


def audit(
    *,
    conn: pyodbc.Connection,
    actor_role: str,
    actor_id: str | None,
    action: str,
    entity: str,
    entity_id: str | None,
    detail: dict[str, Any] | None = None,
) -> None:
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO dbo.AuditLog (ActorRole, ActorId, Action, Entity, EntityId, DetailJson)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        actor_role,
        actor_id,
        action,
        entity,
        entity_id,
        json.dumps(detail, ensure_ascii=False) if detail is not None else None,
    )


def get_student_by_id(conn: pyodbc.Connection, student_id: str) -> dict[str, Any] | None:
    cur = conn.cursor()
    cur.execute(
        """
        SELECT StudentId, FullName, PasswordHash, Department, StudyYear, GPA, RiskLabel
        FROM dbo.Students
        WHERE StudentId = ?
        """,
        student_id,
    )
    row = cur.fetchone()
    return _row_to_dict(cur, row) if row else None


def list_students(conn: pyodbc.Connection) -> list[dict[str, Any]]:
    cur = conn.cursor()
    cur.execute(
        """
        SELECT StudentId, FullName, Department, StudyYear, GPA, RiskLabel
        FROM dbo.Students
        ORDER BY StudentId
        """
    )
    rows = cur.fetchall()
    return [_row_to_dict(cur, r) for r in rows]


def create_student(conn: pyodbc.Connection, s: dict[str, Any]) -> None:
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO dbo.Students (StudentId, FullName, PasswordHash, Department, StudyYear, GPA, RiskLabel)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        s["student_id"],
        s["full_name"],
        hash_password(s["password"]),
        s["department"],
        s["study_year"],
        s.get("gpa"),
        s.get("risk_label"),
    )


def update_student(conn: pyodbc.Connection, student_id: str, s: dict[str, Any]) -> None:
    cur = conn.cursor()
    if s.get("password"):
        cur.execute(
            """
            UPDATE dbo.Students
            SET FullName=?, PasswordHash=?, Department=?, StudyYear=?, GPA=?, RiskLabel=?
            WHERE StudentId=?
            """,
            s["full_name"],
            hash_password(s["password"]),
            s["department"],
            s["study_year"],
            s.get("gpa"),
            s.get("risk_label"),
            student_id,
        )
    else:
        cur.execute(
            """
            UPDATE dbo.Students
            SET FullName=?, Department=?, StudyYear=?, GPA=?, RiskLabel=?
            WHERE StudentId=?
            """,
            s["full_name"],
            s["department"],
            s["study_year"],
            s.get("gpa"),
            s.get("risk_label"),
            student_id,
        )


def delete_student(conn: pyodbc.Connection, student_id: str) -> None:
    cur = conn.cursor()
    cur.execute("DELETE FROM dbo.Students WHERE StudentId = ?", student_id)


def get_admin_by_id(conn: pyodbc.Connection, admin_id: str) -> dict[str, Any] | None:
    cur = conn.cursor()
    cur.execute("SELECT AdminId, PasswordHash FROM dbo.AdminUsers WHERE AdminId = ?", admin_id)
    row = cur.fetchone()
    return _row_to_dict(cur, row) if row else None


def upsert_admin(conn: pyodbc.Connection, admin_id: str, password: str) -> None:
    cur = conn.cursor()
    existing = get_admin_by_id(conn, admin_id)
    if existing:
        cur.execute(
            "UPDATE dbo.AdminUsers SET PasswordHash=? WHERE AdminId=?",
            hash_password(password),
            admin_id,
        )
    else:
        cur.execute(
            "INSERT INTO dbo.AdminUsers (AdminId, PasswordHash) VALUES (?, ?)",
            admin_id,
            hash_password(password),
        )


def verify_student_login(conn: pyodbc.Connection, student_id: str, password: str) -> bool:
    row = get_student_by_id(conn, student_id)
    if not row:
        return False
    return verify_password(password, row["PasswordHash"])


def verify_admin_login(conn: pyodbc.Connection, admin_id: str, password: str) -> bool:
    row = get_admin_by_id(conn, admin_id)
    if not row:
        return False
    return verify_password(password, row["PasswordHash"])


def list_attendance(conn: pyodbc.Connection, student_id: str) -> list[dict[str, Any]]:
    cur = conn.cursor()
    cur.execute(
        """
        SELECT
          CAST(AttendanceId as NVARCHAR(36)) AS AttendanceId,
          StudentId,
          CONVERT(NVARCHAR(10), AttDate, 23) AS AttDate,
          Status,
          CreatedByRole,
          CreatedById
        FROM dbo.Attendance
        WHERE StudentId = ?
        ORDER BY AttDate DESC
        """,
        student_id,
    )
    rows = cur.fetchall()
    return [_row_to_dict(cur, r) for r in rows]


def create_attendance(
    conn: pyodbc.Connection,
    *,
    student_id: str,
    date: str,
    status: str,
    created_by_role: str,
    created_by_id: str | None,
) -> None:
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO dbo.Attendance (StudentId, AttDate, Status, CreatedByRole, CreatedById)
        VALUES (?, ?, ?, ?, ?)
        """,
        student_id,
        date,
        status,
        created_by_role,
        created_by_id,
    )


def update_attendance(conn: pyodbc.Connection, attendance_id: str, *, date: str, status: str) -> None:
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE dbo.Attendance
        SET AttDate=?, Status=?
        WHERE AttendanceId = ?
        """,
        date,
        status,
        attendance_id,
    )


def delete_attendance(conn: pyodbc.Connection, attendance_id: str) -> None:
    cur = conn.cursor()
    cur.execute("DELETE FROM dbo.Attendance WHERE AttendanceId = ?", attendance_id)


def ensure_seed_data(conn: pyodbc.Connection) -> None:
    # Seed admin and a few students if empty
    cur = conn.cursor()
    cur.execute("SELECT COUNT(1) FROM dbo.AdminUsers")
    admin_count = int(cur.fetchone()[0])
    if admin_count == 0:
        upsert_admin(conn, "A001", "admin123")
        audit(conn=conn, actor_role="system", actor_id=None, action="CREATE", entity="AdminUsers", entity_id="A001")

    cur.execute("SELECT COUNT(1) FROM dbo.Students")
    student_count = int(cur.fetchone()[0])
    if student_count == 0:
        demo_students = [
            dict(student_id="S1001", full_name="Aisha Khan", password="student123", department="CSE", study_year="Final Year", gpa=3.62, risk_label="Low"),
            dict(student_id="S1002", full_name="Ravi Kumar", password="student123", department="IT", study_year="Final Year", gpa=2.78, risk_label="Medium"),
            dict(student_id="S1003", full_name="Neha Singh", password="student123", department="CSE", study_year="Third Year", gpa=2.18, risk_label="High"),
        ]
        for s in demo_students:
            create_student(conn, s)
            audit(conn=conn, actor_role="system", actor_id=None, action="CREATE", entity="Students", entity_id=s["student_id"])

