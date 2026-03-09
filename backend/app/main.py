from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.routers import admin, attendance, auth, students
from app.db.migrate import run_migrations


def create_app() -> FastAPI:
    run_migrations()

    app = FastAPI(
        title="Student Attendance API",
        version="1.0.0",
        docs_url="/api/docs",
        redoc_url=None,
    )

    # Allow the frontend to call the API during development.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(students.router)
    app.include_router(attendance.router)
    app.include_router(admin.router)

    @app.get("/api/health")
    def health() -> dict:
        return {"ok": True}

    # Serve the existing frontend folder at /
    root = Path(__file__).resolve().parents[2]  # final_year_project/
    web_dir = root / "frontend"
    if web_dir.exists():
        app.mount("/", StaticFiles(directory=str(web_dir), html=True), name="web")

        @app.get("/")
        def index():
            return FileResponse(str(web_dir / "index.html"))

    return app


app = create_app()

