"""AI provider helper tests."""

from __future__ import annotations

import pytest

from backend.ai.providers import (
    OpenAICompatibleProvider,
    _as_number,
    _correction_result,
    _parse_json_object,
)
from backend.ai.schemas import CorrectionReference


def test_parse_json_object_accepts_markdown_fences() -> None:
    content = '```json\n{"total_score": 12.5, "summary": "Bien"}\n```'
    assert _parse_json_object(content) == {
        "total_score": 12.5,
        "summary": "Bien",
    }


def test_parse_json_object_rejects_empty_response() -> None:
    with pytest.raises(RuntimeError):
        _parse_json_object(None)


def test_as_number_accepts_french_decimal_and_ratios() -> None:
    assert _as_number("12,5") == 12.5
    assert _as_number("15/20") == 15.0
    assert _as_number(7) == 7.0


def test_correction_result_drops_question_details() -> None:
    result = _correction_result(
        {
            "submission_id": "copy-1",
            "total_score": 15,
            "summary": "Travail correct.",
            "questions": [{"question_id": "Q1", "awarded_score": 15}],
        }
    )
    assert result.total_score == 15
    assert result.questions == []
    assert result.summary == "Travail correct."


def test_analyze_reference_only_records_the_file(tmp_path) -> None:
    document = tmp_path / "correction.png"
    document.write_bytes(
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
        b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc\xf8\xcf"
        b"\xc0\x00\x00\x03\x01\x01\x00\xc9\xfe\x92\xef\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    provider = OpenAICompatibleProvider(
        api_key=None,
        model="test-model",
        base_url="https://example.invalid/v1",
    )
    reference = provider.analyze_reference(str(document), "Corriger avec soin")
    assert isinstance(reference, CorrectionReference)
    assert reference.reference_uri == str(document)
    assert reference.questions == []
