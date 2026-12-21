from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ApproachOut(BaseModel):
    id: int
    order_index: int
    kind: str
    title: str
    intuition: str
    problem_observation: str
    reasoning: str
    algorithm_steps: List[str]
    pseudocode: str
    code: Dict[str, str]
    line_explanations: Dict[str, Any]
    dry_run_steps: List[Dict[str, Any]]
    time_complexity: str
    time_complexity_detail: Dict[str, Any]
    space_complexity: str
    space_complexity_detail: Dict[str, Any]
    pros: List[str]
    cons: List[str]
    when_to_use: str
    edge_cases: List[str]

    model_config = {"from_attributes": True}


class TestCaseOut(BaseModel):
    id: int
    input_data: str
    expected_output: str
    is_sample: bool
    explanation: str

    model_config = {"from_attributes": True}


class QuestionListItem(BaseModel):
    id: int
    slug: str
    title: str
    difficulty: str
    main_topic: str
    subtopics: List[str]
    pattern_tags: List[str]
    estimated_minutes: int
    placement_relevance: int
    company_tags: List[str]
    is_verified: bool
    user_status: Optional[str] = "not_started"
    is_bookmarked: bool = False

    model_config = {"from_attributes": True}


class PaginatedQuestions(BaseModel):
    items: List[QuestionListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class QuestionDetailOut(BaseModel):
    id: int
    slug: str
    title: str
    difficulty: str
    main_topic: str
    subtopics: List[str]
    pattern_tags: List[str]
    prerequisite_topics: List[str]
    learning_objectives: List[str]
    problem_statement: str
    input_format: str
    output_format: str
    constraints: List[str]
    examples: List[Dict[str, Any]]
    time_complexity_target: str
    space_complexity_target: str
    estimated_minutes: int
    placement_relevance: int
    company_tags: List[str]
    understand_mode: Dict[str, Any]
    starter_code: Dict[str, str]
    is_verified: bool
    license_metadata: str
    approaches: List[ApproachOut]
    sample_test_cases: List[TestCaseOut]
    user_status: Optional[str] = "not_started"
    is_bookmarked: bool = False
    user_note: str = ""


class QuestionCreate(BaseModel):
    slug: str = Field(min_length=2, max_length=120)
    title: str = Field(min_length=3, max_length=200)
    difficulty: str  # easy | medium | hard | very_hard
    main_topic: str
    subtopics: List[str] = []
    pattern_tags: List[str] = []
    prerequisite_topics: List[str] = []
    learning_objectives: List[str] = []
    problem_statement: str
    input_format: str
    output_format: str
    constraints: List[str] = []
    examples: List[Dict[str, Any]] = []
    time_complexity_target: str = "O(n)"
    space_complexity_target: str = "O(1)"
    estimated_minutes: int = 20
    placement_relevance: int = 5
    company_tags: List[str] = []
    understand_mode: Dict[str, Any] = {}
    starter_code: Dict[str, str] = {}
    approaches: List[Dict[str, Any]] = []
    test_cases: List[Dict[str, Any]] = []
    is_published: bool = True
