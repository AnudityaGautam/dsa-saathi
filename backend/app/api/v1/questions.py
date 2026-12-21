from datetime import date
import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user_optional
from app.models.user import User
from app.models.question import Pattern, Question, Topic
from app.models.learning import Bookmark, Note, UserProgress
from app.schemas.question import PaginatedQuestions, QuestionDetailOut, QuestionListItem

router = APIRouter(tags=["questions"])


@router.get("/topics")
def list_topics(db: Session = Depends(get_db)):
    topics = db.query(Topic).order_by(Topic.order_index.asc()).all()
    counts = {}
    for q in db.query(Question.main_topic).filter(Question.is_published == True).all():
        counts[q.main_topic] = counts.get(q.main_topic, 0) + 1
    return [
        {
            "id": t.id,
            "slug": t.slug,
            "name": t.name,
            "category": t.category,
            "description": t.description,
            "prerequisites": t.prerequisites,
            "question_count": counts.get(t.slug, 0),
        }
        for t in topics
    ]


@router.get("/patterns")
def list_patterns(db: Session = Depends(get_db)):
    patterns = db.query(Pattern).order_by(Pattern.name.asc()).all()
    return [
        {
            "id": p.id,
            "slug": p.slug,
            "name": p.name,
            "summary": p.summary,
            "when_to_use": p.when_to_use,
            "how_to_recognise": p.how_to_recognise,
            "typical_clues": p.typical_clues,
            "templates": p.templates,
            "common_mistakes": p.common_mistakes,
            "complexity_notes": p.complexity_notes,
            "related_patterns": p.related_patterns,
        }
        for p in patterns
    ]


@router.get("/questions", response_model=PaginatedQuestions)
def list_questions(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    difficulty: Optional[str] = None,
    topic: Optional[str] = None,
    pattern: Optional[str] = None,
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    bookmarked_only: bool = False,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    query = db.query(Question).filter(Question.is_published == True)

    if difficulty and difficulty != "all":
        query = query.filter(Question.difficulty == difficulty)
    if topic and topic != "all":
        query = query.filter(Question.main_topic == topic)
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(or_(Question.title.ilike(like), Question.problem_statement.ilike(like)))

    all_matching = query.order_by(Question.id.asc()).all()

    if pattern and pattern != "all":
        all_matching = [q for q in all_matching if pattern in (q.pattern_tags or [])]

    user_progress_map = {}
    bookmark_set = set()
    if current_user:
        for up in db.query(UserProgress).filter(UserProgress.user_id == current_user.id).all():
            user_progress_map[up.question_id] = up.status
        for bm in db.query(Bookmark).filter(Bookmark.user_id == current_user.id).all():
            bookmark_set.add(bm.question_id)

    if bookmarked_only and current_user:
        all_matching = [q for q in all_matching if q.id in bookmark_set]
    if status_filter and status_filter != "all" and current_user:
        all_matching = [
            q for q in all_matching if user_progress_map.get(q.id, "not_started") == status_filter
        ]

    total = len(all_matching)
    total_pages = max(1, math.ceil(total / page_size))
    start = (page - 1) * page_size
    page_items = all_matching[start : start + page_size]

    items = []
    for q in page_items:
        item = QuestionListItem(
            id=q.id,
            slug=q.slug,
            title=q.title,
            difficulty=q.difficulty,
            main_topic=q.main_topic,
            subtopics=q.subtopics or [],
            pattern_tags=q.pattern_tags or [],
            estimated_minutes=q.estimated_minutes,
            placement_relevance=q.placement_relevance,
            company_tags=q.company_tags or [],
            is_verified=q.is_verified,
            user_status=user_progress_map.get(q.id, "not_started"),
            is_bookmarked=q.id in bookmark_set,
        )
        items.append(item)

    return PaginatedQuestions(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/questions/daily-challenge")
def get_daily_challenge(db: Session = Depends(get_db)):
    questions = db.query(Question).filter(Question.is_published == True).order_by(Question.id.asc()).all()
    if not questions:
        raise HTTPException(status_code=404, detail="No questions available")
    idx = date.today().toordinal() % len(questions)
    q = questions[idx]
    return {
        "date": date.today().isoformat(),
        "question": {
            "id": q.id,
            "slug": q.slug,
            "title": q.title,
            "difficulty": q.difficulty,
            "main_topic": q.main_topic,
            "pattern_tags": q.pattern_tags or [],
            "estimated_minutes": q.estimated_minutes,
        },
    }


@router.get("/questions/{slug}", response_model=QuestionDetailOut)
def get_question(
    slug: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    q = db.query(Question).filter(Question.slug == slug, Question.is_published == True).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    user_status = "not_started"
    is_bookmarked = False
    user_note = ""
    if current_user:
        up = db.query(UserProgress).filter(
            UserProgress.user_id == current_user.id, UserProgress.question_id == q.id
        ).first()
        if up:
            user_status = up.status
        bm = db.query(Bookmark).filter(
            Bookmark.user_id == current_user.id, Bookmark.question_id == q.id
        ).first()
        is_bookmarked = bm is not None
        note = db.query(Note).filter(
            Note.user_id == current_user.id, Note.question_id == q.id
        ).first()
        if note:
            user_note = note.content

    sample_cases = [tc for tc in q.test_cases if tc.is_sample]
    return QuestionDetailOut(
        id=q.id,
        slug=q.slug,
        title=q.title,
        difficulty=q.difficulty,
        main_topic=q.main_topic,
        subtopics=q.subtopics or [],
        pattern_tags=q.pattern_tags or [],
        prerequisite_topics=q.prerequisite_topics or [],
        learning_objectives=q.learning_objectives or [],
        problem_statement=q.problem_statement,
        input_format=q.input_format,
        output_format=q.output_format,
        constraints=q.constraints or [],
        examples=q.examples or [],
        time_complexity_target=q.time_complexity_target,
        space_complexity_target=q.space_complexity_target,
        estimated_minutes=q.estimated_minutes,
        placement_relevance=q.placement_relevance,
        company_tags=q.company_tags or [],
        understand_mode=q.understand_mode or {},
        starter_code=q.starter_code or {},
        is_verified=q.is_verified,
        license_metadata=q.license_metadata,
        approaches=q.approaches,
        sample_test_cases=sample_cases,
        user_status=user_status,
        is_bookmarked=is_bookmarked,
        user_note=user_note,
    )
