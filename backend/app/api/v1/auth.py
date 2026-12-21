from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserProfile
from app.schemas.auth import OnboardingUpdate, TokenOut, UserLogin, UserOut, UserRegister
from app.api.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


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
