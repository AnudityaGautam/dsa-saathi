import os
import subprocess
import sys
import tempfile

# Ensure backend/ is on sys.path
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.user import User, UserProfile, Achievement
from app.models.question import Approach, ContentSource, Pattern, Question, TestCase, Topic
from app.data.topics_and_patterns import PATTERNS, TOPICS
from app.data.questions_seed import QUESTIONS
from app.data.questions_extra import EXTRA_QUESTIONS
from app.data.questions_more import MORE_QUESTIONS
from app.data.questions_500 import QUESTIONS_500
from app.api.v1.admin import validate_question_record

ALL_QUESTIONS = QUESTIONS + EXTRA_QUESTIONS + MORE_QUESTIONS + QUESTIONS_500


def verify_python_reference(code: str, test_cases: list) -> tuple[bool, str]:
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "ref.py")
        with open(src, "w", encoding="utf-8") as f:
            f.write(code)
        for tc in test_cases:
            proc = subprocess.run(
                [sys.executable, src],
                input=tc["input_data"],
                capture_output=True,
                text=True,
                timeout=5,
            )
            if proc.returncode != 0:
                return False, f"Runtime error: {proc.stderr}"
            actual = "\n".join(l.rstrip() for l in proc.stdout.strip().splitlines()).strip()
            expected = "\n".join(l.rstrip() for l in tc["expected_output"].strip().splitlines()).strip()
            if actual != expected:
                return False, f"Mismatch: expected {expected!r}, got {actual!r}"
    return True, "OK"


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # 1. Seed default demo student & admin
    if not db.query(User).filter(User.email == "student@dsasaathi.dev").first():
        student = User(
            email="student@dsasaathi.dev",
            username="student",
            full_name="Aarav Sharma",
            hashed_password=hash_password("Student@123"),
            role="student",
        )
        db.add(student)
        db.flush()
        db.add(UserProfile(user_id=student.id, onboarding_completed=True, experience_level="beginner", preferred_language="python"))

    if not db.query(User).filter(User.email == "admin@dsasaathi.dev").first():
        admin = User(
            email="admin@dsasaathi.dev",
            username="admin",
            full_name="DSA Saathi Admin",
            hashed_password=hash_password("Admin@1234"),
            role="admin",
        )
        db.add(admin)
        db.flush()
        db.add(UserProfile(user_id=admin.id, onboarding_completed=True, experience_level="advanced", preferred_language="python"))

    # 2. Seed Topics
    for t in TOPICS:
        if not db.query(Topic).filter(Topic.slug == t["slug"]).first():
            db.add(Topic(**t))

    # 3. Seed Patterns
    for p in PATTERNS:
        if not db.query(Pattern).filter(Pattern.slug == p["slug"]).first():
            db.add(Pattern(**p))

    # 4. Seed Content Source
    src = db.query(ContentSource).filter(ContentSource.name == "DSA Saathi Curated").first()
    if not src:
        src = ContentSource(name="DSA Saathi Curated", license_name="CC-BY-4.0 / MIT", attribution="Original pedagogical problem set by DSA Saathi")
        db.add(src)
        db.flush()

    # 5. Seed Achievements
    for ach in [
        {"slug": "first-solve", "title": "First Breakthrough", "description": "Solved your first DSA problem", "icon": "sparkles", "criteria": {"metric": "total_solved", "target": 1}},
        {"slug": "solver-10", "title": "10 Problems Solved", "description": "Completed 10 DSA problems", "icon": "award", "criteria": {"metric": "total_solved", "target": 10}},
        {"slug": "solver-25", "title": "25 Problems Solved", "description": "Completed 25 DSA problems", "icon": "award", "criteria": {"metric": "total_solved", "target": 25}},
        {"slug": "solver-50", "title": "Half-Century (50 Solved)", "description": "Completed 50 DSA problems", "icon": "trophy", "criteria": {"metric": "total_solved", "target": 50}},
        {"slug": "solver-100", "title": "Centurion (100 Solved)", "description": "Completed 100 DSA problems", "icon": "trophy", "criteria": {"metric": "total_solved", "target": 100}},
        {"slug": "solver-250", "title": "250 Club", "description": "Completed 250 DSA problems", "icon": "crown", "criteria": {"metric": "total_solved", "target": 250}},
        {"slug": "solver-500", "title": "DSA Grandmaster (500 Solved)", "description": "Completed 500 DSA problems", "icon": "crown", "criteria": {"metric": "total_solved", "target": 500}},
        {"slug": "independent-5", "title": "Independent Thinker", "description": "Solved 5 problems without AI assistance", "icon": "brain", "criteria": {"metric": "independent_solved", "target": 5}},
        {"slug": "streak-7", "title": "7-Day Consistency", "description": "Practiced 7 days in a row", "icon": "flame", "criteria": {"metric": "longest_streak", "target": 7}},
        {"slug": "hard-crusher-5", "title": "Hard Problem Crusher", "description": "Solved 5 Hard or Very Hard problems", "icon": "zap", "criteria": {"metric": "hard_solved", "target": 5}},
    ]:
        existing_ach = db.query(Achievement).filter(Achievement.slug == ach["slug"]).first()
        if not existing_ach:
            db.add(Achievement(**ach))
        else:
            existing_ach.criteria = ach["criteria"]
            existing_ach.title = ach["title"]
            existing_ach.description = ach["description"]

    db.commit()

    # 6. Seed & Execute-Verify Questions
    seeded = 0
    verified = 0
    for q_data in ALL_QUESTIONS:
        existing = db.query(Question).filter(Question.slug == q_data["slug"]).first()
        if existing:
            continue

        # Verify optimal Python reference solution against test cases before marking verified
        optimal_app = q_data["approaches"][-1]
        py_code = optimal_app["code"]["python"]
        ok, msg = verify_python_reference(py_code, q_data["test_cases"])
        if not ok:
            print(f"[FAIL] {q_data['slug']}: {msg}")
            continue

        q = Question(
            slug=q_data["slug"],
            title=q_data["title"],
            difficulty=q_data["difficulty"],
            main_topic=q_data["main_topic"],
            subtopics=q_data["subtopics"],
            pattern_tags=q_data["pattern_tags"],
            prerequisite_topics=q_data["prerequisite_topics"],
            learning_objectives=q_data["learning_objectives"],
            problem_statement=q_data["problem_statement"],
            input_format=q_data["input_format"],
            output_format=q_data["output_format"],
            constraints=q_data["constraints"],
            examples=q_data["examples"],
            time_complexity_target=q_data["time_complexity_target"],
            space_complexity_target=q_data["space_complexity_target"],
            estimated_minutes=q_data["estimated_minutes"],
            placement_relevance=q_data["placement_relevance"],
            company_tags=q_data["company_tags"],
            understand_mode=q_data["understand_mode"],
            starter_code=q_data["starter_code"],
            is_published=True,
            is_verified=True,
            source_id=src.id,
            license_metadata="Original - DSA Saathi (CC-BY-4.0)",
        )
        db.add(q)
        db.flush()

        for app in q_data["approaches"]:
            db.add(Approach(question_id=q.id, **app))
        for tc in q_data["test_cases"]:
            db.add(TestCase(question_id=q.id, **tc))

        db.commit()
        db.refresh(q)
        res = validate_question_record(db, q)
        seeded += 1
        if res["is_valid"]:
            verified += 1
        print(f"[OK] Seeded & Verified: {q.slug} ({q.difficulty})")

    total_q = db.query(Question).count()
    total_v = db.query(Question).filter(Question.is_verified == True).count()
    print(f"\nSummary: Newly seeded={seeded}, Newly verified={verified}, Total in DB={total_q}, Total verified={total_v}")
    db.close()


if __name__ == "__main__":
    main()
