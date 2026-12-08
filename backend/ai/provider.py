"""Interchangeable AI provider interface."""

from __future__ import annotations

from abc import ABC, abstractmethod

from backend.ai.schemas import CorrectionReference, ExamCorrectionResult


class AIProvider(ABC):
    @abstractmethod
    def analyze_reference(self, document_text_or_uri: str, instructions: str | None = None) -> CorrectionReference:
        """Analyze the official correction once and return a structured reference."""

    @abstractmethod
    def correct_submission(
        self,
        submission_uri: str,
        reference: CorrectionReference,
        instructions: str | None = None,
    ) -> ExamCorrectionResult:
        """Evaluate one student submission against the prepared reference."""
