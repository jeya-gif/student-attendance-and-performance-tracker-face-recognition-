from .admin import router as admin_router
from .attendance import router as attendance_router
from .auth import router as auth_router
from .students import router as students_router

__all__ = ["admin_router", "attendance_router", "auth_router", "students_router"]

