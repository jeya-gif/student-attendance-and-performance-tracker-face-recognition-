from pydantic import BaseModel


class StudentLoginRequest(BaseModel):
    student_id: str
    password: str


class AdminLoginRequest(BaseModel):
    admin_id: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

