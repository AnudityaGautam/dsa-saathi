from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Topic(Base):
    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)  # Foundations, Arrays & Strings, Searching, etc.
    description: Mapped[str] = mapped_column(Text, default="")
    order_index: Mapped[int] = mapped_column(Integer, default=0)
    prerequisites: Mapped[list] = mapped_column(JSON, default=list)


class Pattern(Base):
    __tablename__ = "patterns"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    when_to_use: Mapped[str] = mapped_column(Text, nullable=False)
    how_to_recognise: Mapped[list] = mapped_column(JSON, default=list)
    typical_clues: Mapped[list] = mapped_column(JSON, default=list)
    templates: Mapped[dict] = mapped_column(JSON, default=dict)  # {python, cpp, java}
    common_mistakes: Mapped[list] = mapped_column(JSON, default=list)
    complexity_notes: Mapped[str] = mapped_column(Text, default="")
    related_patterns: Mapped[list] = mapped_column(JSON, default=list)


class ContentSource(Base):
    __tablename__ = "content_sources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    license_name: Mapped[str] = mapped_column(String(80), nullable=False)
    attribution: Mapped[str] = mapped_column(Text, default="")
    url: Mapped[str] = mapped_column(String(500), default="")


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # easy | medium | hard | very_hard
    main_topic: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    subtopics: Mapped[list] = mapped_column(JSON, default=list)
    pattern_tags: Mapped[list] = mapped_column(JSON, default=list)
    prerequisite_topics: Mapped[list] = mapped_column(JSON, default=list)
    learning_objectives: Mapped[list] = mapped_column(JSON, default=list)

    problem_statement: Mapped[str] = mapped_column(Text, nullable=False)
    input_format: Mapped[str] = mapped_column(Text, nullable=False)
    output_format: Mapped[str] = mapped_column(Text, nullable=False)
    constraints: Mapped[list] = mapped_column(JSON, default=list)
    examples: Mapped[list] = mapped_column(JSON, default=list)  # [{input, output, explanation}]

    time_complexity_target: Mapped[str] = mapped_column(String(80), default="O(n)")
    space_complexity_target: Mapped[str] = mapped_column(String(80), default="O(1)")
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=20)
    placement_relevance: Mapped[int] = mapped_column(Integer, default=5)  # 1-10
    company_tags: Mapped[list] = mapped_column(JSON, default=list)

    # Understand Mode metadata
    understand_mode: Mapped[dict] = mapped_column(JSON, default=dict)
    # {
    #   analogy, beginner_explanation, pattern_clues, data_structures_needed,
    #   guiding_questions, hints (1..5), similar_question_slugs,
    #   visualiser_type, visualiser_default_input
    # }

    starter_code: Mapped[dict] = mapped_column(JSON, default=dict)  # {python, cpp, java}
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    source_id: Mapped[int | None] = mapped_column(ForeignKey("content_sources.id"), nullable=True)
    license_metadata: Mapped[str] = mapped_column(String(120), default="Original - DSA Saathi")

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    approaches: Mapped[list["Approach"]] = relationship("Approach", back_populates="question", cascade="all, delete-orphan", order_by="Approach.order_index")
    test_cases: Mapped[list["TestCase"]] = relationship("TestCase", back_populates="question", cascade="all, delete-orphan")


class QuestionTopic(Base):
    __tablename__ = "question_topics"
    __table_args__ = (UniqueConstraint("question_id", "topic_id", name="uq_question_topic"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id", ondelete="CASCADE"), index=True)


class QuestionPattern(Base):
    __tablename__ = "question_patterns"
    __table_args__ = (UniqueConstraint("question_id", "pattern_id", name="uq_question_pattern"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    pattern_id: Mapped[int] = mapped_column(ForeignKey("patterns.id", ondelete="CASCADE"), index=True)


class Approach(Base):
    __tablename__ = "approaches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True, nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=1)
    kind: Mapped[str] = mapped_column(String(30), nullable=False)  # brute_force | better | optimal | alternative
    title: Mapped[str] = mapped_column(String(160), nullable=False)

    intuition: Mapped[str] = mapped_column(Text, nullable=False)
    problem_observation: Mapped[str] = mapped_column(Text, nullable=False)
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    algorithm_steps: Mapped[list] = mapped_column(JSON, default=list)
    pseudocode: Mapped[str] = mapped_column(Text, default="")
    code: Mapped[dict] = mapped_column(JSON, default=dict)  # {python, cpp, java}
    line_explanations: Mapped[dict] = mapped_column(JSON, default=dict)  # {python: [{line, code, explanation, variable_changes, if_removed}]}
    dry_run_steps: Mapped[list] = mapped_column(JSON, default=list)  # [{step, description, state: {...}, highlight_line}]

    time_complexity: Mapped[str] = mapped_column(String(80), nullable=False)
    time_complexity_detail: Mapped[dict] = mapped_column(JSON, default=dict)  # {best, average, worst, explanation}
    space_complexity: Mapped[str] = mapped_column(String(80), nullable=False)
    space_complexity_detail: Mapped[dict] = mapped_column(JSON, default=dict)  # {auxiliary, total, explanation}

    pros: Mapped[list] = mapped_column(JSON, default=list)
    cons: Mapped[list] = mapped_column(JSON, default=list)
    when_to_use: Mapped[str] = mapped_column(Text, default="")
    edge_cases: Mapped[list] = mapped_column(JSON, default=list)

    question: Mapped["Question"] = relationship("Question", back_populates="approaches")


class TestCase(Base):
    __tablename__ = "test_cases"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True, nullable=False)
    input_data: Mapped[str] = mapped_column(Text, nullable=False)
    expected_output: Mapped[str] = mapped_column(Text, nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=False)
    explanation: Mapped[str] = mapped_column(Text, default="")

    question: Mapped["Question"] = relationship("Question", back_populates="test_cases")


class ContentValidationRecord(Base):
    __tablename__ = "content_validation_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True, nullable=False)
    is_valid: Mapped[bool] = mapped_column(Boolean, default=False)
    checks: Mapped[dict] = mapped_column(JSON, default=dict)
    errors: Mapped[list] = mapped_column(JSON, default=list)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
