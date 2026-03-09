from pydantic import BaseModel


class AttendancePublic(BaseModel):
    attendance_id: str
    student_id: str
    date: str
    status: str
    created_by_role: str
    created_by_id: str | None


class AttendanceCreate(BaseModel):
    date: str  # YYYY-MM-DD
    status: str  # Present/Absent


class AttendanceCreateAdmin(BaseModel):
    student_id: str
    date: str
    status: str


class AttendanceUpdate(BaseModel):
    date: str
    status: str

