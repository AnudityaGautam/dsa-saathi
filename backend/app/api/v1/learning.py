from datetime import date, datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.user import Achievement, DailyActivity, User, UserAchievement, UserProfile
from app.models.question import Question, Topic
from app.models.learning import (
    Bookmark,
    LearningPlan,
    MockInterview,
    PlanTask,
    RevisionSchedule,
    Submission,
    TopicMastery,
    UserProgress,
)
from app.services.learning_service import compute_placement_readiness, schedule_spaced_revision

router = APIRouter(tags=["learning"])

ROADMAP_TEMPLATES = [
    {
        "slug": "foundations-30",
        "title": "DSA Foundations — 30 Days",
        "duration_days": 30,
        "daily_minutes": 45,
        "audience": "Absolute Beginners",
        "description": "Gentle introduction to complexity, arrays, strings, hashing, recursion, and basic searching.",
        "topics": ["foundations", "arrays-and-strings", "searching", "recursion-and-backtracking"],
    },
    {
        "slug": "beginner-intermediate-60",
        "title": "Beginner to Intermediate — 60 Days",
        "duration_days": 60,
        "daily_minutes": 60,
        "audience": "Students who know basic programming",
        "description": "Builds fluency across linear data structures, binary search, trees, and core interview patterns.",
        "topics": ["arrays-and-strings", "searching", "linear-data-structures", "trees", "greedy-algorithms"],
    },
    {
        "slug": "placement-prep-90",
        "title": "Placement Preparation — 90 Days",
        "duration_days": 90,
        "daily_minutes": 75,
        "audience": "Internship & Campus Placement Aspirants",
        "description": "Complete placement coverage: arrays, sliding window, trees, graphs, heaps, and dynamic programming with weekly revision.",
        "topics": ["arrays-and-strings", "searching", "linear-data-structures", "trees", "graphs", "dynamic-programming", "greedy-algorithms"],
    },
    {
        "slug": "advanced-dsa-120",
        "title": "Advanced DSA — 120 Days",
        "duration_days": 120,
        "daily_minutes": 90,
        "audience": "Product-Based Company Interviews",
        "description": "Deep mastery of advanced trees, tries, DSU, segment trees, shortest paths, and multi-dimensional DP.",
        "topics": ["trees", "advanced-data-structures", "graphs", "dynamic-programming", "advanced-algorithms"],
    },
    {
        "slug": "competitive-programming",
        "title": "Competitive Programming Track",
        "duration_days": 90,
        "daily_minutes": 90,
        "audience": "Competitive Programmers",
        "description": "Number theory, bitmasks, segment trees, graph flows, string matching, and DP optimizations.",
        "topics": ["foundations", "advanced-data-structures", "graphs", "dynamic-programming", "advanced-algorithms"],
    },
]

class RevisionReviewRequest(BaseModel):
    question_id: int
    outcome: str

class ActivateRoadmapRequest(BaseModel):
    template_slug: str
    custom_title: Optional[str] = None
    duration_days: Optional[int] = None
    daily_minutes: Optional[int] = None
    topics: Optional[List[str]] = None

class StartMockRequest(BaseModel):
    duration_minutes: int = 45
    topic_filter: str = "mixed"
    difficulty_filter: str = "medium"

class FinishMockRequest(BaseModel):
    understanding_notes: str = ""
    approach_notes: str = ""
    complexity_notes: str = ""

@router.get("/dashboard")
def get_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    progress_rows = db.query(UserProgress).filter(UserProgress.user_id == user.id).all()
    questions = {q.id: q for q in db.query(Question).filter(Question.is_published == True).all()}

    solved_statuses = ("solved_independently", "solved_with_help", "mastered")
    total_attempted = len(progress_rows)
    solved_rows = [p for p in progress_rows if p.status in solved_statuses]
    total_solved = len(solved_rows)
    independent_solves = sum(1 for p in solved_rows if p.status in ("solved_independently", "mastered") and not p.ai_assisted)
    ai_assisted_solves = total_solved - independent_solves
    needs_revision_count = sum(1 for p in progress_rows if p.status == "needs_revision")

    diff_totals = {"easy": 0, "medium": 0, "hard": 0, "very_hard": 0}
    diff_solved = {"easy": 0, "medium": 0, "hard": 0, "very_hard": 0}
    for q in questions.values():
        if q.difficulty in diff_totals:
            diff_totals[q.difficulty] += 1
    for p in solved_rows:
        q = questions.get(p.question_id)
        if q and q.difficulty in diff_solved:
            diff_solved[q.difficulty] += 1

    submissions = db.query(Submission).filter(Submission.user_id == user.id).all()
    accepted_subs = sum(1 for s in submissions if s.status == "Accepted")
    accuracy = round((accepted_subs / len(submissions)) * 100, 1) if submissions else 0.0

    topics = db.query(Topic).order_by(Topic.order_index.asc()).all()
    mastery_rows = {m.topic_slug: m for m in db.query(TopicMastery).filter(TopicMastery.user_id == user.id).all()}
    topic_mastery = []
    for t in topics:
        m = mastery_rows.get(t.slug)
        topic_mastery.append(
            {
                "slug": t.slug,
                "name": t.name,
                "solved_count": m.solved_count if m else 0,
                "attempted_count": m.attempted_count if m else 0,
                "mastery_score": m.mastery_score if m else 0.0,
            }
        )

    sorted_topics = sorted(topic_mastery, key=lambda x: x["mastery_score"], reverse=True)
    strongest = [t for t in sorted_topics if t["solved_count"] > 0][:3]
    weakest = [t for t in reversed(sorted_topics) if t["attempted_count"] > 0 or t["solved_count"] == 0][:3]

    since = date.today() - timedelta(days=29)
    activities = (
        db.query(DailyActivity)
        .filter(DailyActivity.user_id == user.id, DailyActivity.activity_date >= since)
        .order_by(DailyActivity.activity_date.asc())
        .all()
    )

    due_revisions = (
        db.query(RevisionSchedule)
        .filter(RevisionSchedule.user_id == user.id, RevisionSchedule.next_revision_date <= date.today())
        .count()
    )
    bookmarks_count = db.query(Bookmark).filter(Bookmark.user_id == user.id).count()

    mocks = db.query(MockInterview).filter(MockInterview.user_id == user.id, MockInterview.status == "completed").all()
    mock_avg = sum(m.score for m in mocks) / len(mocks) if mocks else 0.0

    topics_covered = sum(1 for t in topic_mastery if t["solved_count"] > 0)
    readiness = compute_placement_readiness(
        independent_solves=independent_solves,
        total_solved=total_solved,
        topics_covered=topics_covered,
        total_topics=max(1, len(topics)),
        hard_or_vh_solved=diff_solved["hard"] + diff_solved["very_hard"],
        streak_days=profile.current_streak if profile else 0,
        mock_avg_score=mock_avg,
    )

    recent_progress = sorted(
        [p for p in progress_rows if p.last_attempted_at is not None],
        key=lambda p: p.last_attempted_at,
        reverse=True,
    )[:6]
    recent_questions = []
    for p in recent_progress:
        q = questions.get(p.question_id)
        if q:
            recent_questions.append(
                {
                    "id": q.id,
                    "slug": q.slug,
                    "title": q.title,
                    "difficulty": q.difficulty,
                    "main_topic": q.main_topic,
                    "status": p.status,
                }
            )

    all_ach = db.query(Achievement).order_by(Achievement.id.asc()).all()
    earned_map = {
        ua.achievement_id: ua.earned_at.isoformat()
        for ua in db.query(UserAchievement).filter(UserAchievement.user_id == user.id).all()
    }
    hard_total_solved = diff_solved["hard"] + diff_solved["very_hard"]
    longest_streak = profile.longest_streak if profile else 0
    achievements_list = []
    for ach in all_ach:
        crit = ach.criteria or {}
        metric = crit.get("metric", "total_solved")
        target = int(crit.get("target", 1))
        current_val = {
            "total_solved": total_solved,
            "independent_solved": independent_solves,
            "longest_streak": longest_streak,
            "hard_solved": hard_total_solved,
        }.get(metric, 0)
        achievements_list.append(
            {
                "slug": ach.slug,
                "title": ach.title,
                "description": ach.description,
                "icon": ach.icon,
                "earned": ach.id in earned_map,
                "earned_at": earned_map.get(ach.id),
                "progress": min(current_val, target),
                "target": target,
            }
        )

    return {
        "stats": {
            "total_questions": len(questions),
            "total_attempted": total_attempted,
            "total_solved": total_solved,
            "independent_solves": independent_solves,
            "ai_assisted_solves": ai_assisted_solves,
            "needs_revision_count": needs_revision_count,
            "due_revisions": due_revisions,
            "bookmarks_count": bookmarks_count,
            "accuracy": accuracy,
            "current_streak": profile.current_streak if profile else 0,
            "longest_streak": profile.longest_streak if profile else 0,
            "total_practice_minutes": profile.total_practice_minutes if profile else 0,
        },
        "difficulty_progress": {
            k: {"solved": diff_solved[k], "total": diff_totals[k]} for k in diff_totals
        },
        "topic_mastery": topic_mastery,
        "strongest_topics": strongest,
        "weakest_topics": weakest,
        "readiness": readiness,
        "activity_history": [
            {
                "date": a.activity_date.isoformat(),
                "solved": a.questions_solved,
                "attempted": a.questions_attempted,
                "submissions": a.submissions_count,
                "minutes": a.practice_minutes,
            }
            for a in activities
        ],
        "recent_questions": recent_questions,
        "achievements": achievements_list,
    }

@router.get("/revision")
def get_revisions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(RevisionSchedule).filter(RevisionSchedule.user_id == user.id).order_by(RevisionSchedule.next_revision_date.asc()).all()
    q_ids = [r.question_id for r in rows]
    questions = {q.id: q for q in db.query(Question).filter(Question.id.in_(q_ids)).all()} if q_ids else {}
    today = date.today()
    items = []
    for r in rows:
        q = questions.get(r.question_id)
        if not q:
            continue
        items.append(
            {
                "id": r.id,
                "question_id": q.id,
                "slug": q.slug,
                "title": q.title,
                "difficulty": q.difficulty,
                "main_topic": q.main_topic,
                "pattern_tags": q.pattern_tags or [],
                "stage": r.stage,
                "interval_days": r.interval_days,
                "next_revision_date": r.next_revision_date.isoformat(),
                "is_due": r.next_revision_date <= today,
            }
        )
    return {"items": items, "due_count": sum(1 for i in items if i["is_due"])}

@router.post("/revision/review")
def review_question(payload: RevisionReviewRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rev = schedule_spaced_revision(db, user.id, payload.question_id, payload.outcome)
    db.commit()
    return {"next_revision_date": rev.next_revision_date.isoformat(), "stage": rev.stage, "interval_days": rev.interval_days}

@router.get("/roadmaps")
def get_roadmaps(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plans = db.query(LearningPlan).filter(LearningPlan.user_id == user.id).order_by(LearningPlan.created_at.desc()).all()
    out_plans = []
    for p in plans:
        tasks = db.query(PlanTask).filter(PlanTask.plan_id == p.id).order_by(PlanTask.day_number.asc()).all()
        out_plans.append(
            {
                "id": p.id,
                "slug": p.slug,
                "title": p.title,
                "duration_days": p.duration_days,
                "daily_minutes": p.daily_minutes,
                "is_active": p.is_active,
                "completed_tasks": sum(1 for t in tasks if t.is_completed),
                "total_tasks": len(tasks),
                "tasks": [
                    {
                        "id": t.id,
                        "day_number": t.day_number,
                        "title": t.title,
                        "topic_slug": t.topic_slug,
                        "question_slugs": t.question_slugs,
                        "is_revision_day": t.is_revision_day,
                        "is_completed": t.is_completed,
                    }
                    for t in tasks
                ],
            }
        )
    return {"templates": ROADMAP_TEMPLATES, "user_plans": out_plans}

@router.post("/roadmaps/activate")
def activate_roadmap(payload: ActivateRoadmapRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tmpl = next((t for t in ROADMAP_TEMPLATES if t["slug"] == payload.template_slug), None)
    if not tmpl and payload.template_slug != "custom":
        raise HTTPException(status_code=404, detail="Roadmap template not found")

    title = payload.custom_title or (tmpl["title"] if tmpl else "Custom DSA Plan")
    duration = payload.duration_days or (tmpl["duration_days"] if tmpl else 30)
    daily_mins = payload.daily_minutes or (tmpl["daily_minutes"] if tmpl else 45)
    topics = payload.topics or (tmpl["topics"] if tmpl else ["arrays-and-strings", "searching", "trees"])

    db.query(LearningPlan).filter(LearningPlan.user_id == user.id).update({"is_active": False})

    plan = LearningPlan(
        user_id=user.id,
        slug=payload.template_slug,
        title=title,
        duration_days=duration,
        daily_minutes=daily_mins,
        is_active=True,
    )
    db.add(plan)
    db.flush()

    all_questions = db.query(Question).filter(Question.is_published == True).order_by(Question.difficulty.asc(), Question.id.asc()).all()
    topic_questions = [q for q in all_questions if q.main_topic in topics] or all_questions

    total_days_to_generate = min(duration, 30)  # Generate first 30 days of structured schedule
    q_idx = 0
    for day in range(1, total_days_to_generate + 1):
        is_rev = day % 7 == 0
        if is_rev:
            db.add(
                PlanTask(
                    plan_id=plan.id,
                    day_number=day,
                    title=f"Day {day}: Weekly Revision & Assessment",
                    topic_slug="revision",
                    question_slugs=[],
                    is_revision_day=True,
                )
            )
        else:
            batch = []
            if topic_questions:
                q1 = topic_questions[q_idx % len(topic_questions)]
                batch.append(q1.slug)
                q_idx += 1
                if daily_mins >= 60 and len(topic_questions) > 1:
                    q2 = topic_questions[q_idx % len(topic_questions)]
                    if q2.slug != q1.slug:
                        batch.append(q2.slug)
                    q_idx += 1
                topic_slug = q1.main_topic
            else:
                topic_slug = topics[day % len(topics)]
            db.add(
                PlanTask(
                    plan_id=plan.id,
                    day_number=day,
                    title=f"Day {day}: Practice {topic_slug.replace('-', ' ').title()}",
                    topic_slug=topic_slug,
                    question_slugs=batch,
                    is_revision_day=False,
                )
            )

    db.commit()
    return {"plan_id": plan.id, "title": plan.title}

@router.post("/roadmaps/tasks/{task_id}/toggle")
def toggle_plan_task(task_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(PlanTask).filter(PlanTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    plan = db.query(LearningPlan).filter(LearningPlan.id == task.plan_id, LearningPlan.user_id == user.id).first()
    if not plan:
        raise HTTPException(status_code=403, detail="Not authorized")
    task.is_completed = not task.is_completed
    db.commit()
    return {"is_completed": task.is_completed}

@router.get("/mock-interviews")
def list_mocks(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    mocks = db.query(MockInterview).filter(MockInterview.user_id == user.id).order_by(MockInterview.started_at.desc()).all()
    return [
        {
            "id": m.id,
            "duration_minutes": m.duration_minutes,
            "topic_filter": m.topic_filter,
            "difficulty_filter": m.difficulty_filter,
            "question_ids": m.question_ids,
            "status": m.status,
            "score": m.score,
            "feedback": m.feedback,
            "started_at": m.started_at.isoformat(),
            "completed_at": m.completed_at.isoformat() if m.completed_at else None,
        }
        for m in mocks
    ]

@router.post("/mock-interviews/start")
def start_mock(payload: StartMockRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q_query = db.query(Question).filter(Question.is_published == True)
    if payload.topic_filter != "mixed":
        q_query = q_query.filter(Question.main_topic == payload.topic_filter)
    if payload.difficulty_filter != "mixed":
        q_query = q_query.filter(Question.difficulty == payload.difficulty_filter)
    candidates = q_query.limit(10).all()
    if not candidates:
        candidates = db.query(Question).filter(Question.is_published == True).limit(2).all()

    count = 2 if payload.duration_minutes >= 45 else 1
    selected = candidates[:count]
    mock = MockInterview(
        user_id=user.id,
        duration_minutes=payload.duration_minutes,
        topic_filter=payload.topic_filter,
        difficulty_filter=payload.difficulty_filter,
        question_ids=[q.id for q in selected],
        status="in_progress",
    )
    db.add(mock)
    db.commit()
    db.refresh(mock)

    return {
        "id": mock.id,
        "duration_minutes": mock.duration_minutes,
        "questions": [
            {"id": q.id, "slug": q.slug, "title": q.title, "difficulty": q.difficulty, "main_topic": q.main_topic}
            for q in selected
        ],
    }

@router.post("/mock-interviews/{mock_id}/finish")
def finish_mock(
    mock_id: int,
    payload: FinishMockRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    mock = db.query(MockInterview).filter(MockInterview.id == mock_id, MockInterview.user_id == user.id).first()
    if not mock:
        raise HTTPException(status_code=404, detail="Mock interview not found")

    subs = (
        db.query(Submission)
        .filter(
            Submission.user_id == user.id,
            Submission.question_id.in_(mock.question_ids),
            Submission.created_at >= mock.started_at,
        )
        .all()
    )
    solved_ids = {s.question_id for s in subs if s.status == "Accepted"}
    code_score = round((len(solved_ids) / max(1, len(mock.question_ids))) * 60)
    comm_score = 20 if len(payload.approach_notes.strip()) > 20 else 10
    comp_score = 20 if len(payload.complexity_notes.strip()) > 10 else 8
    total_score = min(100, code_score + comm_score + comp_score)

    feedback = {
        "problem_understanding": "Clear breakdown recorded." if payload.understanding_notes.strip() else "Tip: Write down constraints and edge cases before coding.",
        "approach_selection": "Good explanation of chosen pattern." if len(payload.approach_notes.strip()) > 20 else "Explain brute-force vs optimal trade-offs aloud.",
        "code_correctness": f"Solved {len(solved_ids)} of {len(mock.question_ids)} interview problems with Accepted status.",
        "complexity_analysis": "Complexity documented." if payload.complexity_notes.strip() else "Always state Time & Space complexity explicitly.",
        "communication": "Structured notes" if comm_score == 20 else "Add more structured reasoning during practice.",
        "edge_cases": "Verify empty/single-element and boundary inputs.",
    }

    mock.status = "completed"
    mock.score = total_score
    mock.feedback = feedback
    mock.completed_at = datetime.now(timezone.utc)
    db.commit()
    return {"id": mock.id, "score": total_score, "feedback": feedback}
