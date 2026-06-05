from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=120)
    phone: str = Field(min_length=5, max_length=40)
    email: EmailStr


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: str
    username: str
    name: str
    phone: str
    email: EmailStr


class LetterCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    body: str = Field(min_length=1, max_length=20000)
    unlock_at: datetime


class LetterListItem(BaseModel):
    id: str
    title: str
    unlock_at: datetime
    created_at: datetime
    is_unlocked: bool


class LetterDetail(BaseModel):
    id: str
    title: str
    unlock_at: datetime
    created_at: datetime
    is_unlocked: bool
    body: str | None

