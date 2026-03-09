from pydantic import BaseModel


class StudentPublic(BaseModel):
    student_id: str
    full_name: str
    department: str
    study_year: str
    gpa: float | None = None
    risk_label: str | None = None


class StudentCreate(BaseModel):
    student_id: str
    full_name: str
    password: str
    department: str
    study_year: str
    gpa: float | None = None
    risk_label: str | None = None


class StudentUpdate(BaseModel):
    full_name: str
    password: str | None = None
    department: str
    study_year: str
    gpa: float | None = None
    risk_label: str | None = None

