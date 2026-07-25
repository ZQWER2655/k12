from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)
    grade_level: str = Field(..., pattern="^(primary_low|primary_high|middle_school|high_school)$")

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    email: EmailStr
    avatar: Optional[str]
    role: str
    grade_level: str
    learning_style: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class UserProfileUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    avatar: Optional[str]
    grade_level: Optional[str] = Field(None, pattern="^(primary_low|primary_high|middle_school|high_school)$")
    learning_style: Optional[str] = Field(None, pattern="^(visual|auditory|kinesthetic|reading)$")

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    refresh_token: Optional[str] = None
    expires_in: int

class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    refresh_token: str
    expires_in: int
    user: UserResponse

class ErrorResponse(BaseModel):
    detail: str
    code: Optional[int] = None
    field: Optional[str] = None
