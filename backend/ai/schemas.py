"""Pydantic schemas for AI correction outputs."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class AIModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ReferenceQuestion(AIModel):
    question_id: str
    expected_answer: str
    steps: list[str] = Field(default_factory=list)
    max_score: float = Field(ge=0)
    criteria: list[str] = Field(default_factory=list)


class CorrectionReference(AIModel):
    exam_id: str = ""
    reference_uri: str | None = None
    total_marks: float | None = None
    questions: list[ReferenceQuestion] = Field(default_factory=list)


class QuestionEvaluation(AIModel):
    question_id: str
    awarded_score: float = Field(ge=0)
    max_score: float = Field(ge=0)
    feedback: str
    confidence: float = Field(ge=0, le=1)


class ExamCorrectionResult(AIModel):
    submission_id: str
    total_score: float = Field(ge=0)
    questions: list[QuestionEvaluation] = Field(default_factory=list)
    summary: str
