"""Mock AI provider for tests and local development."""

from __future__ import annotations

from backend.ai.provider import AIProvider
from backend.ai.schemas import (
    CorrectionReference,
    ExamCorrectionResult,
)


class MockAIProvider(AIProvider):
    def analyze_reference(
        self, document_text_or_uri: str, instructions: str | None = None
    ) -> CorrectionReference:
        # The evaluation is based on the uploaded file, not on extracted questions.
        return CorrectionReference(exam_id="mock-exam", reference_uri=document_text_or_uri)

    def correct_submission(
        self,
        submission_uri: str,
        reference: CorrectionReference,
        instructions: str | None = None,
    ) -> ExamCorrectionResult:
        return ExamCorrectionResult(
            submission_id="mock-submission",
            total_score=1.0,
            questions=[],
            summary="Mock correction",
        )
