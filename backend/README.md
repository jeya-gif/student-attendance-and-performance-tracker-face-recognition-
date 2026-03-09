# Backend (FastAPI + SQL Server)

This backend connects to **Microsoft SQL Server** using **pyodbc** and exposes a REST API consumed by the `frontend/` UI.

## 1) Prerequisites

- Windows + SQL Server (your instance: `MIRAL\SQLEXPRESS`)
- Database exists: `StudentAttendanceDB`
- ODBC driver installed (Microsoft ODBC Driver for SQL Server recommended)

## 2) Setup (PowerShell)

From `d:\final_year_project\backend`:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Edit `.env` if needed:

```text
ODBC_CONNECTION_STRING=DRIVER={SQL Server};SERVER=MIRAL\\SQLEXPRESS;DATABASE=StudentAttendanceDB;Trusted_Connection=yes;
```

## 3) Run the server

```powershell
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Open the UI (served by the backend):
- `http://127.0.0.1:8000/`

## 4) Database schema

The initial schema script is:
- `db/migrations/001_init.sql`

It creates:
- `dbo.Students`
- `dbo.AdminUsers`
- `dbo.Attendance` (unique per student per date)
- `dbo.AuditLog` (records login + create/update/delete changes)

## 5) API endpoints (summary)

- `POST /api/auth/student/login`
- `POST /api/auth/admin/login`
- `GET /api/students/me` (student)
- `GET /api/students` (admin)
- `POST /api/students` (admin)
- `PUT /api/students/{student_id}` (admin)
- `DELETE /api/students/{student_id}` (admin)
- `GET /api/attendance/me` (student)
- `POST /api/attendance/me` (student)
- `GET /api/attendance?student_id=S1001` (admin)
- `POST /api/attendance` (admin)
- `PUT /api/attendance/{attendance_id}` (admin)
- `DELETE /api/attendance/{attendance_id}` (admin)
- `GET /api/admin/audit` (admin)

