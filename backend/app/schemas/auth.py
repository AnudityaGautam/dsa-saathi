from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_]+$")
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email_or_username: str
    password: str


class OnboardingUpdate(BaseModel):
    experience_level: str
    preferred_language: str
    current_dsa_knowledge: str
    learning_goal: str
    target_duration_days: int = Field(ge=7, le=365)
    daily_practice_minutes: int = Field(ge=15, le=360)
    explanation_style: str
    theme_preference: Optional[str] = None


class UserProfileOut(BaseModel):
    onboarding_completed: bool
    experience_level: str
    preferred_language: str
    current_dsa_knowledge: str
    learning_goal: str
    target_duration_days: int
    daily_practice_minutes: int
    explanation_style: str
    current_streak: int
    longest_streak: int
    last_active_date: Optional[date]
    total_practice_minutes: int
    ai_requests_today: int
    theme_preference: str

    model_config = {"from_attributes": True}


class UserOut(BaseModel):
    id: int
    email: EmailStr
    username: str
    full_name: str
    role: str
    created_at: datetime
    profile: Optional[UserProfileOut] = None

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
