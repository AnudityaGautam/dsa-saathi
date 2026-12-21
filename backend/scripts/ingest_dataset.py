"""
Bulk Question Ingestion Pipeline for DSA Saathi.
Imports authorized / open-source (MIT / CC-BY) JSON or JSONL problem datasets,
validates every record, and inserts into PostgreSQL/SQLite.

Usage:
    python scripts/ingest_dataset.py --file path/to/questions.jsonl
"""
import argparse
import json
import os
import sys

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.core.database import Base, SessionLocal, engine
from app.models.question import Approach, Question, TestCase
from app.api.v1.admin import validate_question_record


def ingest_file(path: str):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    imported = 0
    skipped = 0

    with open(path, "r", encoding="utf-8") as f:
        if path.endswith(".jsonl"):
            records = [json.loads(line) for line in f if line.strip()]
        else:
            data = json.load(f)
            records = data if isinstance(data, list) else data.get("questions", [])

    for item in records:
        slug = item.get("slug")
        if not slug or db.query(Question).filter(Question.slug == slug).first():
            skipped += 1
            continue

        q = Question(
            slug=slug,
            title=item["title"],
            difficulty=item.get("difficulty", "medium"),
            main_topic=item.get("main_topic", "arrays-and-strings"),
            subtopics=item.get("subtopics", []),
            pattern_tags=item.get("pattern_tags", []),
            prerequisite_topics=item.get("prerequisite_topics", []),
            learning_objectives=item.get("learning_objectives", []),
            problem_statement=item["problem_statement"],
            input_format=item.get("input_format", "Standard input"),
            output_format=item.get("output_format", "Standard output"),
            constraints=item.get("constraints", []),
            examples=item.get("examples", []),
            time_complexity_target=item.get("time_complexity_target", "O(n)"),
            space_complexity_target=item.get("space_complexity_target", "O(1)"),
            estimated_minutes=item.get("estimated_minutes", 20),
            placement_relevance=item.get("placement_relevance", 5),
            company_tags=item.get("company_tags", []),
            understand_mode=item.get("understand_mode", {}),
            starter_code=item.get("starter_code", {}),
            license_metadata=item.get("license_metadata", "Open-Source Import"),
            is_published=True,
        )
        db.add(q)
        db.flush()

        for idx, app in enumerate(item.get("approaches", []), start=1):
            db.add(Approach(question_id=q.id, order_index=idx, **app))
        for tc in item.get("test_cases", []):
            db.add(TestCase(question_id=q.id, **tc))

        db.commit()
        db.refresh(q)
        validate_question_record(db, q)
        imported += 1

    db.close()
    print(f"Ingestion complete: imported={imported}, skipped={skipped}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--file", required=True, help="Path to .json or .jsonl dataset")
    args = parser.parse_args()
    ingest_file(args.file)
