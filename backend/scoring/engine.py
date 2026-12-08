"""Scoring engine independent of LLMs."""

from __future__ import annotations

from decimal import Decimal, InvalidOperation

from backend.ai.schemas import ExamCorrectionResult


class ScoringError(ValueError):
    pass


def validate_and_score(result: ExamCorrectionResult, total_marks: float) -> tuple[Decimal, dict]:
    """Validate an AI result and return (score, details)."""
    computed_total = 0.0
    for question in result.questions:
        if question.awarded_score < 0:
            raise ScoringError(f"Negative score for question {question.question_id}")
        if question.awarded_score > question.max_score:
            raise ScoringError(
                f"Awarded score exceeds max score for question {question.question_id}"
            )
        computed_total += question.awarded_score

    if result.questions and abs(computed_total - result.total_score) > 1e-6:
        raise ScoringError("total_score does not match sum of question scores")

    if result.total_score < 0 or result.total_score > total_marks:
        raise ScoringError("total_score is outside exam bounds")

    try:
        score = Decimal(str(result.total_score)).quantize(Decimal("0.01"))
    except InvalidOperation as exc:
        raise ScoringError("Invalid score value") from exc

    details = {
        "total_score": result.total_score,
        "summary": result.summary,
        "questions": [q.model_dump() for q in result.questions],
    }
    return score, details
