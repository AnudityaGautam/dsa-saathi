from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.database import get_db
from app.api.deps import get_current_user_optional
from app.models.user import User, UserProfile
from app.models.question import Question
from app.models.learning import AIMessage, AISession
from app.services.ai_service import generate_saathi_response

router = APIRouter(prefix="/ai", tags=["ai"])
settings = get_settings()

class AIAssistRequest(BaseModel):
    question_id: int
    action: str = "chat"
    language: str = "python"
    code: str = ""
    execution_status: str = ""
    stderr: str = ""
    stdout: str = ""
    selected_line: str = ""
    hint_level: int = 1
    user_message: str = ""

@router.post("/assist")
async def ai_assist(
    payload: AIAssistRequest,
    user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    q = db.query(Question).filter(Question.id == payload.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    profile = None
    if user:
        profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
        today = date.today()
        if profile:
            if profile.ai_quota_reset_date != today:
                profile.ai_requests_today = 0
                profile.ai_quota_reset_date = today
            if profile.ai_requests_today >= settings.AI_DAILY_QUOTA:
                raise HTTPException(
                    status_code=429,
                    detail=f"Daily SAATHI AI quota ({settings.AI_DAILY_QUOTA} requests) reached. Try again tomorrow.",
                )
            profile.ai_requests_today += 1

    session = None
    if user:
        session = (
            db.query(AISession)
            .filter(AISession.user_id == user.id, AISession.question_id == q.id)
            .first()
        )
        if not session:
            session = AISession(user_id=user.id, question_id=q.id)
            db.add(session)
            db.flush()

    um = q.understand_mode or {}
    context = {
        "question_title": q.title,
        "problem_statement": q.problem_statement,
        "language": payload.language,
        "code": payload.code,
        "execution_status": payload.execution_status,
        "stderr": payload.stderr,
        "stdout": payload.stdout,
        "selected_line": payload.selected_line,
        "hint_level": payload.hint_level,
        "skill_level": profile.experience_level if profile else "beginner",
        "question_hints": um.get("hints", []),
        "analogy": um.get("analogy", ""),
        "beginner_explanation": um.get("beginner_explanation", ""),
        "pattern_tags": q.pattern_tags or [],
    }

    reply_text, provider_used = await generate_saathi_response(
        action=payload.action,
        context=context,
        user_message=payload.user_message,
    )

    if session:
        db.add(
            AIMessage(
                session_id=session.id,
                role="user",
                action=payload.action,
                content=payload.user_message or payload.action,
                provider_used=provider_used,
            )
        )
        db.add(
            AIMessage(
                session_id=session.id,
                role="assistant",
                action=payload.action,
                content=reply_text,
                provider_used=provider_used,
            )
        )
    if user:
        db.commit()

    return {
        "reply": reply_text,
        "provider_used": provider_used,
        "remaining_quota": max(0, settings.AI_DAILY_QUOTA - (profile.ai_requests_today if profile else 0)),
    }
