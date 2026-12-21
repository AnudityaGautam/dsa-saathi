from datetime import datetime, timedelta, timezone
import hashlib
import secrets
import smtplib
from email.message import EmailMessage
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import EmailOTP, User, UserProfile
from app.schemas.auth import OnboardingUpdate, TokenOut, UserLogin, UserOut, UserRegister
from app.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])
settings = get_settings()


class SendOTPRequest(BaseModel):
    email: EmailStr


class VerifyOTPRequest(BaseModel):
    email: EmailStr
    code: str = Field(min_length=6, max_length=6)
    full_name: str = ""


def _hash_otp(email: str, code: str) -> str:
    return hashlib.sha256(f"{email.lower()}:{code}:{settings.SECRET_KEY}".encode("utf-8")).hexdigest()


def _send_gmail_otp(to_email: str, code: str) -> bool:
    if not (settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD):
        return False
    msg = EmailMessage()
    msg["Subject"] = "Your DSA Saathi Verification Code"
    msg["From"] = settings.SMTP_FROM or settings.SMTP_USER
    msg["To"] = to_email
    msg.set_content(
        f"Your DSA Saathi 6-digit verification code is: {code}\n\n"
        "This code expires in 10 minutes. If you did not request this, you can ignore this email."
    )
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
        server.starttls()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(msg)
    return True


@router.post("/send-otp")
def send_otp(payload: SendOTPRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    code = f"{secrets.randbelow(1000000):06d}"
    otp = EmailOTP(
        email=email,
        code_hash=_hash_otp(email, code),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
    )
    db.add(otp)
    db.commit()

    try:
        sent = _send_gmail_otp(email, code)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to send email via SMTP: {exc}")

    if not sent:
        return {
            "sent": False,
            "message": "SMTP is not configured on the server yet. Set SMTP_HOST, SMTP_USER, and SMTP_PASSWORD (Gmail App Password) in backend env vars.",
            "dev_code": code if settings.APP_ENV == "development" else None,
        }

    return {"sent": True, "message": f"6-digit verification code sent to {email}."}


@router.post("/verify-otp", response_model=TokenOut)
def verify_otp(payload: VerifyOTPRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    otp = (
        db.query(EmailOTP)
        .filter(EmailOTP.email == email, EmailOTP.used == False)
        .order_by(EmailOTP.created_at.desc())
        .first()
    )
    if not otp:
        raise HTTPException(status_code=400, detail="No active verification code found. Request a new code.")

    exp = otp.expires_at if otp.expires_at.tzinfo else otp.expires_at.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) > exp:
        raise HTTPException(status_code=400, detail="Verification code expired. Request a new code.")

    if otp.attempts >= 5:
        raise HTTPException(status_code=429, detail="Too many failed attempts. Request a new code.")

    if otp.code_hash != _hash_otp(email, payload.code.strip()):
        otp.attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid verification code.")

    otp.used = True

    user = db.query(User).filter(User.email == email).first()
    if not user:
        base_un = email.split("@")[0].replace(".", "_")[:20] or "learner"
        un = base_un
        suffix = 1
        while db.query(User).filter(User.username == un).first():
            un = f"{base_un}_{suffix}"
            suffix += 1
        user = User(
            email=email,
            username=un,
            full_name=(payload.full_name.strip() or base_un),
            hashed_password=hash_password(secrets.token_urlsafe(24)),
            role="student",
        )
        db.add(user)
        db.flush()
        db.add(UserProfile(user_id=user.id))

    db.commit()
    db.refresh(user)
    token = create_access_token(str(user.id), {"role": user.role})
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    existing = (
        db.query(User)
        .filter(or_(User.email == payload.email.lower(), User.username == payload.username.lower()))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email or username already exists",
        )

    user = User(
        email=payload.email.lower(),
        username=payload.username.lower(),
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role="student",
    )
    db.add(user)
    db.flush()

    profile = UserProfile(user_id=user.id)
    db.add(profile)
    db.commit()
    db.refresh(user)

    token = create_access_token(str(user.id), {"role": user.role})
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    identifier = payload.email_or_username.strip().lower()
    user = (
        db.query(User)
        .filter(or_(User.email == identifier, User.username == identifier))
        .first()
    )
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password",
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    token = create_access_token(str(user.id), {"role": user.role})
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.put("/onboarding", response_model=UserOut)
def update_onboarding(
    payload: OnboardingUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    profile.experience_level = payload.experience_level
    profile.preferred_language = payload.preferred_language
    profile.current_dsa_knowledge = payload.current_dsa_knowledge
    profile.learning_goal = payload.learning_goal
    profile.target_duration_days = payload.target_duration_days
    profile.daily_practice_minutes = payload.daily_practice_minutes
    profile.explanation_style = payload.explanation_style
    if payload.theme_preference in ("dark", "light"):
        profile.theme_preference = payload.theme_preference
    profile.onboarding_completed = True

    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)
