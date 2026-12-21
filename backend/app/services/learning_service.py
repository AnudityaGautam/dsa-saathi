from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.models.user import Achievement, DailyActivity, UserAchievement, UserProfile
from app.models.learning import RevisionSchedule, TopicMastery, UserProgress
from app.models.question import Question

def record_daily_activity(
    db: Session,
    user_id: int,
    attempted_delta: int = 0,
    solved_delta: int = 0,
    submission_delta: int = 0,
    minutes_delta: int = 0,
) -> None:
    today = date.today()
    act = (
        db.query(DailyActivity)
        .filter(DailyActivity.user_id == user_id, DailyActivity.activity_date == today)
        .first()
    )
    if not act:
        act = DailyActivity(
            user_id=user_id,
            activity_date=today,
            questions_attempted=0,
            questions_solved=0,
            submissions_count=0,
            practice_minutes=0,
        )
        db.add(act)
    act.questions_attempted = (act.questions_attempted or 0) + attempted_delta
    act.questions_solved = (act.questions_solved or 0) + solved_delta
    act.submissions_count = (act.submissions_count or 0) + submission_delta
    act.practice_minutes = (act.practice_minutes or 0) + minutes_delta

    profile = db.query(UserProfile).filter(UserProfile.user_id == user_id).first()
    if profile:
        if profile.last_active_date != today:
            if profile.last_active_date == today - timedelta(days=1):
                profile.current_streak += 1
            else:
                profile.current_streak = 1
            profile.longest_streak = max(profile.longest_streak, profile.current_streak)
            profile.last_active_date = today
        profile.total_practice_minutes += minutes_delta

def schedule_spaced_revision(
    db: Session,
    user_id: int,
    question_id: int,
    outcome: str,
) -> RevisionSchedule:
    """
    SM-2 inspired spaced repetition scheduler.
    outcome: 'understood' | 'solved_independently' | 'needs_revision' | 'could_not_solve'
    """
    rev = (
        db.query(RevisionSchedule)
        .filter(RevisionSchedule.user_id == user_id, RevisionSchedule.question_id == question_id)
        .first()
    )
    if not rev:
        rev = RevisionSchedule(
            user_id=user_id,
            question_id=question_id,
            stage=1,
            interval_days=1,
            ease_factor=2.5,
            next_revision_date=date.today() + timedelta(days=1),
        )
        db.add(rev)

    if outcome in ("needs_revision", "could_not_solve"):
        rev.stage = 1
        rev.interval_days = 1 if outcome == "could_not_solve" else 2
        rev.ease_factor = max(1.3, rev.ease_factor - 0.2)
    elif outcome == "understood":
        rev.stage = min(4, rev.stage + 1)
        rev.interval_days = {1: 3, 2: 7, 3: 14, 4: 30}[rev.stage]
    elif outcome == "solved_independently":
        rev.stage = min(4, rev.stage + 1)
        rev.ease_factor = min(3.0, rev.ease_factor + 0.1)
        rev.interval_days = round(rev.interval_days * rev.ease_factor) if rev.stage > 1 else 4

    rev.next_revision_date = date.today() + timedelta(days=rev.interval_days)
    rev.last_reviewed_at = datetime.now(timezone.utc)
    return rev

def update_topic_mastery(db: Session, user_id: int, topic_slug: str, solved: bool) -> None:
    tm = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == user_id, TopicMastery.topic_slug == topic_slug)
        .first()
    )
    if not tm:
        tm = TopicMastery(user_id=user_id, topic_slug=topic_slug, solved_count=0, attempted_count=0, mastery_score=0.0)
        db.add(tm)
    tm.attempted_count += 1
    if solved:
        tm.solved_count += 1
    total_in_topic = max(1, db.query(Question).filter(Question.main_topic == topic_slug, Question.is_published == True).count())
    tm.mastery_score = round(min(100.0, (tm.solved_count / total_in_topic) * 100.0), 1)

def compute_placement_readiness(
    independent_solves: int,
    total_solved: int,
    topics_covered: int,
    total_topics: int,
    hard_or_vh_solved: int,
    streak_days: int,
    mock_avg_score: float,
) -> dict:
    """
    Transparent multi-factor placement readiness score (0-100):
    - Independent Solving Ratio & Volume (30%)
    - Topic Coverage (25%)
    - Difficulty Progression (20%)
    - Consistency / Streak (15%)
    - Mock Interview Performance (10%)
    """
    indep_ratio = (independent_solves / total_solved) if total_solved > 0 else 0.0
    volume_factor = min(1.0, total_solved / 50.0)
    indep_score = round((0.6 * indep_ratio + 0.4 * volume_factor) * 30, 1)

    topic_score = round((topics_covered / max(1, total_topics)) * 25, 1)
    diff_score = round(min(1.0, hard_or_vh_solved / 15.0) * 20, 1)
    consistency_score = round(min(1.0, streak_days / 14.0) * 15, 1)
    mock_score = round((mock_avg_score / 100.0) * 10, 1)

    total = round(min(100.0, indep_score + topic_score + diff_score + consistency_score + mock_score), 1)
    return {
        "total_score": total,
        "breakdown": {
            "independent_solving": {"score": indep_score, "max": 30},
            "topic_coverage": {"score": topic_score, "max": 25},
            "difficulty_progression": {"score": diff_score, "max": 20},
            "consistency": {"score": consistency_score, "max": 15},
            "mock_interviews": {"score": mock_score, "max": 10},
        },
        "explanation": (
            "Readiness is weighted across independent solving (30%), topic breadth (25%), "
            "Hard/Very Hard progression (20%), 14-day consistency (15%), and mock interviews (10%)."
        ),
    }


def evaluate_and_award_achievements(db: Session, user_id: int) -> list[dict]:
    solved_statuses = ("solved_independently", "solved_with_help", "mastered")
    rows = db.query(UserProgress).filter(UserProgress.user_id == user_id).all()
    solved_rows = [r for r in rows if r.status in solved_statuses]
    total_solved = len(solved_rows)
    indep_solved = sum(1 for r in solved_rows if r.status in ("solved_independently", "mastered") and not r.ai_assisted)

    q_ids = [r.question_id for r in solved_rows]
    hard_solved = 0
    if q_ids:
        hard_solved = (
            db.query(Question)
            .filter(Question.id.in_(q_ids), Question.difficulty.in_(("hard", "very_hard")))
            .count()
        )

    profile = db.query(UserProfile).filter(UserProfile.user_id == user_id).first()
    streak = profile.longest_streak if profile else 0

    all_ach = db.query(Achievement).all()
    already = {ua.achievement_id for ua in db.query(UserAchievement).filter(UserAchievement.user_id == user_id).all()}
    newly_earned = []

    for ach in all_ach:
        if ach.id in already:
            continue
        crit = ach.criteria or {}
        metric = crit.get("metric")
        target = int(crit.get("target", 1))
        val = 0
        if metric == "total_solved":
            val = total_solved
        elif metric == "independent_solved":
            val = indep_solved
        elif metric == "longest_streak":
            val = streak
        elif metric == "hard_solved":
            val = hard_solved

        if val >= target:
            db.add(UserAchievement(user_id=user_id, achievement_id=ach.id))
            newly_earned.append({"slug": ach.slug, "title": ach.title, "description": ach.description, "icon": ach.icon})

    return newly_earned
