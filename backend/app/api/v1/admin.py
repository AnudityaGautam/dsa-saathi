from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import require_admin
from app.models.user import User
from app.models.question import Approach, ContentValidationRecord, Question, TestCase
from app.schemas.question import QuestionCreate

router = APIRouter(prefix="/admin", tags=["admin"])


def validate_question_record(db: Session, q: Question) -> dict:
    errors = []
    checks = {
        "has_problem_statement": len((q.problem_statement or "").strip()) >= 20,
        "has_examples": len(q.examples or []) >= 1,
        "has_approaches": len(q.approaches or []) >= 1,
        "has_all_languages": True,
        "has_test_cases": len(q.test_cases or []) >= 2,
        "has_understand_mode": bool((q.understand_mode or {}).get("analogy")),
        "has_license": bool((q.license_metadata or "").strip()),
    }
    if not checks["has_problem_statement"]:
        errors.append("Problem statement is too short or missing.")
    if not checks["has_examples"]:
        errors.append("At least 1 example is required.")
    if not checks["has_approaches"]:
        errors.append("At least 1 approach is required.")
    for app in q.approaches:
        code = app.code or {}
        if not (code.get("python") and code.get("cpp") and code.get("java")):
            checks["has_all_languages"] = False
            errors.append(f"Approach '{app.title}' is missing Python, C++, or Java code.")
    if not checks["has_test_cases"]:
        errors.append("At least 2 test cases are required.")
    if not checks["has_understand_mode"]:
        errors.append("Understand Mode analogy/explanation is missing.")
    if not checks["has_license"]:
        errors.append("License metadata is missing.")

    is_valid = all(checks.values())
    q.is_verified = is_valid
    rec = ContentValidationRecord(question_id=q.id, is_valid=is_valid, checks=checks, errors=errors)
    db.add(rec)
    db.commit()
    return {"question_id": q.id, "slug": q.slug, "is_valid": is_valid, "checks": checks, "errors": errors}


@router.get("/quality-report")
def quality_report(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    questions = db.query(Question).all()
    by_diff = {"easy": 0, "medium": 0, "hard": 0, "very_hard": 0}
    verified_count = 0
    published_count = 0
    for q in questions:
        if q.difficulty in by_diff:
            by_diff[q.difficulty] += 1
        if q.is_verified:
            verified_count += 1
        if q.is_published:
            published_count += 1
    return {
        "total_questions": len(questions),
        "published_count": published_count,
        "verified_count": verified_count,
        "by_difficulty": by_diff,
        "target_distribution": {"easy": 500, "medium": 900, "hard": 450, "very_hard": 150, "total": 2000},
    }


@router.post("/questions")
def create_question(payload: QuestionCreate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.query(Question).filter(Question.slug == payload.slug).first():
        raise HTTPException(status_code=409, detail="Question slug already exists")

    q = Question(
        slug=payload.slug,
        title=payload.title,
        difficulty=payload.difficulty,
        main_topic=payload.main_topic,
        subtopics=payload.subtopics,
        pattern_tags=payload.pattern_tags,
        prerequisite_topics=payload.prerequisite_topics,
        learning_objectives=payload.learning_objectives,
        problem_statement=payload.problem_statement,
        input_format=payload.input_format,
        output_format=payload.output_format,
        constraints=payload.constraints,
        examples=payload.examples,
        time_complexity_target=payload.time_complexity_target,
        space_complexity_target=payload.space_complexity_target,
        estimated_minutes=payload.estimated_minutes,
        placement_relevance=payload.placement_relevance,
        company_tags=payload.company_tags,
        understand_mode=payload.understand_mode,
        starter_code=payload.starter_code,
        is_published=payload.is_published,
    )
    db.add(q)
    db.flush()

    for idx, app in enumerate(payload.approaches, start=1):
        db.add(
            Approach(
                question_id=q.id,
                order_index=app.get("order_index", idx),
                kind=app.get("kind", "optimal"),
                title=app.get("title", "Approach"),
                intuition=app.get("intuition", ""),
                problem_observation=app.get("problem_observation", ""),
                reasoning=app.get("reasoning", ""),
                algorithm_steps=app.get("algorithm_steps", []),
                pseudocode=app.get("pseudocode", ""),
                code=app.get("code", {}),
                line_explanations=app.get("line_explanations", {}),
                dry_run_steps=app.get("dry_run_steps", []),
                time_complexity=app.get("time_complexity", "O(n)"),
                time_complexity_detail=app.get("time_complexity_detail", {}),
                space_complexity=app.get("space_complexity", "O(1)"),
                space_complexity_detail=app.get("space_complexity_detail", {}),
                pros=app.get("pros", []),
                cons=app.get("cons", []),
                when_to_use=app.get("when_to_use", ""),
                edge_cases=app.get("edge_cases", []),
            )
        )

    for tc in payload.test_cases:
        db.add(
            TestCase(
                question_id=q.id,
                input_data=tc["input_data"],
                expected_output=tc["expected_output"],
                is_sample=tc.get("is_sample", False),
                explanation=tc.get("explanation", ""),
            )
        )

    db.commit()
    db.refresh(q)
    validation = validate_question_record(db, q)
    return {"id": q.id, "slug": q.slug, "validation": validation}


@router.post("/validate/{question_id}")
def validate_question(question_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    return validate_question_record(db, q)


@router.post("/questions/{question_id}/toggle-publish")
def toggle_publish(question_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    q.is_published = not q.is_published
    db.commit()
    return {"id": q.id, "is_published": q.is_published}


@router.delete("/questions/{question_id}")
def delete_question(question_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    db.delete(q)
    db.commit()
    return {"deleted": True}
