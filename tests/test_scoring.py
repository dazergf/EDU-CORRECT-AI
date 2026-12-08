"""Scoring engine tests."""

from __future__ import annotations

import pytest

from backend.ai.schemas import ExamCorrectionResult, QuestionEvaluation
from backend.scoring.engine import ScoringError, validate_and_score


def test_valid_score() -> None:
    result = ExamCorrectionResult(
        submission_id="s1",
        total_score=7.5,
        questions=[
            QuestionEvaluation(question_id="q1", awarded_score=4.5, max_score=5, feedback="ok", confidence=0.9),
            QuestionEvaluation(question_id="q2", awarded_score=3.0, max_score=5, feedback="ok", confidence=0.8),
        ],
        summary="good",
    )
    score, details = validate_and_score(result, 10)
    assert score == __import__("decimal").Decimal("7.50")
    assert details["total_score"] == 7.5


def test_score_mismatch() -> None:
    result = ExamCorrectionResult(
        submission_id="s1",
        total_score=10,
        questions=[
            QuestionEvaluation(question_id="q1", awarded_score=4.5, max_score=5, feedback="ok", confidence=0.9),
        ],
        summary="bad",
    )
    with pytest.raises(ScoringError):
        validate_and_score(result, 10)


def test_score_exceeds_max() -> None:
    result = ExamCorrectionResult(
        submission_id="s1",
        total_score=6,
        questions=[
            QuestionEvaluation(question_id="q1", awarded_score=6, max_score=5, feedback="ok", confidence=0.9),
        ],
        summary="bad",
    )
    with pytest.raises(ScoringError):
        validate_and_score(result, 10)
