from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.question import Question, TestCase
from app.models.learning import Bookmark, CodeDraft, ExecutionResult, Note, Submission, UserProgress
from app.services.executor_service import execute_code_batch
from app.services.learning_service import (
    evaluate_and_award_achievements,
    record_daily_activity,
    schedule_spaced_revision,
    update_topic_mastery,
)

router = APIRouter(tags=["submissions"])

class RunCodeRequest(BaseModel):
    question_id: int
    language: str
    code: str
    custom_input: Optional[str] = None

class SubmitCodeRequest(BaseModel):
    question_id: int
    language: str
    code: str
    ai_assisted: bool = False

class DraftSaveRequest(BaseModel):
    question_id: int
    approach_kind: str = "optimal"
    language: str
    code: str

class NoteSaveRequest(BaseModel):
    question_id: int
    content: str

class UnderstandConfirmRequest(BaseModel):
    question_id: int
    outcome: str  # understood | needs_revision | could_not_solve | solved_independently

@router.post("/run")
async def run_code(
    payload: RunCodeRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Question).filter(Question.id == payload.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    if payload.custom_input is not None:
        test_cases = [{"id": None, "input_data": payload.custom_input, "expected_output": ""}]
    else:
        samples = db.query(TestCase).filter(TestCase.question_id == q.id, TestCase.is_sample == True).all()
        if not samples:
            samples = db.query(TestCase).filter(TestCase.question_id == q.id).limit(2).all()
        test_cases = [
            {"id": tc.id, "input_data": tc.input_data, "expected_output": tc.expected_output}
            for tc in samples
        ]

    exec_out = await execute_code_batch(payload.language, payload.code, test_cases)
    return {
        "mode": "custom" if payload.custom_input is not None else "sample",
        "status": exec_out.get("status"),
        "passed_count": exec_out.get("passed_count", 0),
        "total_count": exec_out.get("total_count", len(test_cases)),
        "runtime_ms": exec_out.get("runtime_ms", 0.0),
        "stderr": exec_out.get("stderr", ""),
        "results": exec_out.get("results", []),
    }

@router.post("/submit")
async def submit_code(
    payload: SubmitCodeRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Question).filter(Question.id == payload.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    all_cases = db.query(TestCase).filter(TestCase.question_id == q.id).all()
    if not all_cases:
        raise HTTPException(status_code=400, detail="No test cases configured for this question")

    test_cases = [
        {"id": tc.id, "input_data": tc.input_data, "expected_output": tc.expected_output}
        for tc in all_cases
    ]

    exec_out = await execute_code_batch(payload.language, payload.code, test_cases)
    status_str = exec_out.get("status", "Runtime Error")
    passed = exec_out.get("passed_count", 0)
    total = exec_out.get("total_count", len(test_cases))
    accepted = status_str == "Accepted" and passed == total

    sub = Submission(
        user_id=user.id,
        question_id=q.id,
        language=payload.language,
        code=payload.code,
        mode="submit",
        status=status_str,
        passed_count=passed,
        total_count=total,
        runtime_ms=exec_out.get("runtime_ms"),
        stderr=exec_out.get("stderr", ""),
        stdout=(exec_out.get("results") or [{}])[0].get("actual_output", "") if exec_out.get("results") else "",
    )
    db.add(sub)
    db.flush()

    for res in exec_out.get("results", []):
        db.add(
            ExecutionResult(
                submission_id=sub.id,
                test_case_id=res.get("test_case_id"),
                status=res.get("status", status_str),
                actual_output=res.get("actual_output", ""),
                expected_output=res.get("expected_output", ""),
                runtime_ms=res.get("runtime_ms"),
                error_message=res.get("error_message", ""),
            )
        )

    up = db.query(UserProgress).filter(UserProgress.user_id == user.id, UserProgress.question_id == q.id).first()
    first_attempt = up is None
    already_solved = up is not None and up.status in ("solved_independently", "solved_with_help", "mastered")
    if not up:
        up = UserProgress(user_id=user.id, question_id=q.id, status="attempted", attempts_count=0)
        db.add(up)

    up.attempts_count += 1
    up.last_attempted_at = datetime.now(timezone.utc)
    if payload.ai_assisted:
        up.ai_assisted = True

    if accepted:
        up.solved_at = datetime.now(timezone.utc)
        up.status = "solved_with_help" if up.ai_assisted else "solved_independently"
        schedule_spaced_revision(db, user.id, q.id, "solved_independently" if not up.ai_assisted else "understood")
    elif not already_solved:
        up.status = "attempted"

    update_topic_mastery(db, user.id, q.main_topic, solved=accepted and not already_solved)
    record_daily_activity(
        db,
        user.id,
        attempted_delta=1 if first_attempt else 0,
        solved_delta=1 if (accepted and not already_solved) else 0,
        submission_delta=1,
        minutes_delta=5,
    )

    newly_earned = evaluate_and_award_achievements(db, user.id) if accepted else []
    db.commit()
    return {
        "submission_id": sub.id,
        "status": status_str,
        "passed_count": passed,
        "total_count": total,
        "runtime_ms": exec_out.get("runtime_ms", 0.0),
        "stderr": exec_out.get("stderr", ""),
        "results": exec_out.get("results", []),
        "newly_earned_achievements": newly_earned,
    }

@router.get("/drafts/{question_id}")
def get_draft(
    question_id: int,
    approach_kind: str = "optimal",
    language: str = "python",
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    draft = (
        db.query(CodeDraft)
        .filter(
            CodeDraft.user_id == user.id,
            CodeDraft.question_id == question_id,
            CodeDraft.approach_kind == approach_kind,
            CodeDraft.language == language,
        )
        .first()
    )
    return {"code": draft.code if draft else None, "updated_at": draft.updated_at if draft else None}

@router.put("/drafts")
def save_draft(
    payload: DraftSaveRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    draft = (
        db.query(CodeDraft)
        .filter(
            CodeDraft.user_id == user.id,
            CodeDraft.question_id == payload.question_id,
            CodeDraft.approach_kind == payload.approach_kind,
            CodeDraft.language == payload.language,
        )
        .first()
    )
    if not draft:
        draft = CodeDraft(
            user_id=user.id,
            question_id=payload.question_id,
            approach_kind=payload.approach_kind,
            language=payload.language,
            code=payload.code,
        )
        db.add(draft)
    else:
        draft.code = payload.code
    db.commit()
    return {"saved": True}

@router.post("/bookmarks/{question_id}")
def toggle_bookmark(
    question_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    bm = db.query(Bookmark).filter(Bookmark.user_id == user.id, Bookmark.question_id == question_id).first()
    if bm:
        db.delete(bm)
        db.commit()
        return {"bookmarked": False}
    db.add(Bookmark(user_id=user.id, question_id=question_id))
    db.commit()
    return {"bookmarked": True}

@router.put("/notes")
def save_note(
    payload: NoteSaveRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = db.query(Note).filter(Note.user_id == user.id, Note.question_id == payload.question_id).first()
    if not note:
        note = Note(user_id=user.id, question_id=payload.question_id, content=payload.content)
        db.add(note)
    else:
        note.content = payload.content
    db.commit()
    return {"saved": True}

@router.post("/understand-confirm")
def confirm_understanding(
    payload: UnderstandConfirmRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Question).filter(Question.id == payload.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    up = db.query(UserProgress).filter(UserProgress.user_id == user.id, UserProgress.question_id == q.id).first()
    if not up:
        up = UserProgress(user_id=user.id, question_id=q.id, status="attempted")
        db.add(up)

    up.understanding_level = payload.outcome
    if payload.outcome == "needs_revision":
        up.status = "needs_revision"
    elif payload.outcome == "solved_independently" and up.status not in ("mastered",):
        up.status = "solved_independently"
    elif payload.outcome == "understood" and up.status == "not_started":
        up.status = "attempted"

    rev = schedule_spaced_revision(db, user.id, q.id, payload.outcome)
    db.commit()
    return {"status": up.status, "next_revision_date": rev.next_revision_date.isoformat()}
