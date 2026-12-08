"""Concrete AI provider implementations."""

from __future__ import annotations

import base64
import json
import mimetypes
import os
import re
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import httpx

from backend.ai.provider import AIProvider
from backend.ai.schemas import CorrectionReference, ExamCorrectionResult

MAX_PDF_PAGES = 6
PDF_RENDER_DPI = 120


def _read_document(uri: str) -> tuple[bytes, str]:
    if uri.startswith(("http://", "https://")):
        response = httpx.get(uri, timeout=60)
        response.raise_for_status()
        content_type = response.headers.get("content-type", "image/png").split(";")[0]
        return response.content, content_type

    raw_path = Path(uri)
    # Stored URIs look like "/uploads/<name>", but the uploads directory is
    # relative to the project root. Keep genuine absolute paths (tests, local
    # tooling) working as well.
    path = raw_path if raw_path.is_absolute() and raw_path.exists() else Path(uri.lstrip("/"))
    if not path.exists():
        raise FileNotFoundError(f"Document not found: {uri}")
    content_type = mimetypes.guess_type(str(path))[0] or "image/png"
    return path.read_bytes(), content_type


def _pdf_to_data_urls(data: bytes) -> list[str]:
    """Render the first pages of a PDF to PNG data URLs.

    Most vision APIs do not accept PDF files directly through the
    OpenAI-compatible ``image_url`` field, so the document is rasterised
    with poppler's ``pdftoppm`` before being sent.
    """

    with tempfile.TemporaryDirectory() as tmp:
        source = Path(tmp) / "document.pdf"
        source.write_bytes(data)
        output = Path(tmp) / "page"
        command = [
            "pdftoppm",
            "-png",
            "-r",
            str(PDF_RENDER_DPI),
            "-f",
            "1",
            "-l",
            str(MAX_PDF_PAGES),
            str(source),
            str(output),
        ]
        try:
            subprocess.run(
                command,
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
            )
        except FileNotFoundError as exc:
            raise RuntimeError(
                "pdftoppm is required to read PDF files (install poppler-utils)"
            ) from exc
        except subprocess.CalledProcessError as exc:
            detail = exc.stderr.decode("utf-8", errors="replace").strip()
            raise RuntimeError(f"Could not render PDF document: {detail}") from exc

        pages = sorted(Path(tmp).glob("page-*.png"))
        if not pages:
            raise RuntimeError("No page could be rendered from the PDF document")
        return [
            f"data:image/png;base64,{base64.b64encode(page.read_bytes()).decode()}"
            for page in pages
        ]


def _image_data_urls(uri: str) -> list[str]:
    """Return one or more image data URLs for a document."""

    data, content_type = _read_document(uri)
    if content_type == "application/pdf" or uri.lower().split("?")[0].endswith(".pdf"):
        return _pdf_to_data_urls(data)

    if content_type == "image/svg+xml":
        raise RuntimeError(
            "SVG documents are not supported by the AI provider; upload a PDF or an image"
        )

    encoded = base64.b64encode(data).decode("ascii")
    return [f"data:{content_type};base64,{encoded}"]


def _openai_image_blocks(uri: str) -> list[dict[str, Any]]:
    return [
        {"type": "image_url", "image_url": {"url": data_url}}
        for data_url in _image_data_urls(uri)
    ]


def _claude_image_blocks(uri: str) -> list[dict[str, Any]]:
    blocks: list[dict[str, Any]] = []
    for data_url in _image_data_urls(uri):
        header, encoded = data_url.split(",", 1)
        media_type = header.split(";")[0].split(":", 1)[1]
        blocks.append(
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": media_type,
                    "data": encoded,
                },
            }
        )
    return blocks


def _parse_json_object(content: str | None) -> dict[str, Any]:
    if not content:
        raise RuntimeError("The AI returned an empty response")
    start = content.find("{")
    end = content.rfind("}")
    if start == -1 or end == -1:
        raise RuntimeError(f"The AI did not return a JSON object: {content[:300]}")
    try:
        value = json.loads(content[start : end + 1])
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"The AI returned invalid JSON: {content[:300]}") from exc
    if not isinstance(value, dict):
        raise TypeError("The AI response must be a JSON object")
    return value


def _as_number(value: Any) -> float:
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        match = re.search(r"-?\d+(?:[.,]\d+)?", value)
        if match:
            return float(match.group(0).replace(",", "."))
    raise ValueError(f"The AI returned an invalid score: {value!r}")


def _grading_prompt(reference: CorrectionReference, instructions: str | None = None) -> str:
    if reference.total_marks is not None:
        scale = f"The exam is graded out of {reference.total_marks:g}."
    else:
        scale = "Infer the maximum score from the official correction document."

    prompt = (
        "You are an exam grader. Compare the student's submission with the official "
        "correction document. Evaluate the whole submission, not individual questions. "
        "Return only a valid JSON object matching this schema: "
        '{"submission_id": "<id>", "total_score": <number>, '
        '"summary": "<short feedback in French>"}. '
        "Do not add a questions field. "
        f"{scale} "
        "The official correction pages come first, then the student's submission pages. "
        "If the student's pages are blank, incomplete, or come from a different exam, "
        "return total_score 0 and explain why in summary. "
        "Never refuse and never ask for more pages: always return the JSON object."
    )
    if instructions:
        prompt += f"\nInstructions: {instructions}"
    return prompt


def _correction_result(data: dict[str, Any]) -> ExamCorrectionResult:
    # Only keep the file-level fields. The grading UI no longer exposes
    # question-by-question details.
    return ExamCorrectionResult(
        submission_id=str(data.get("submission_id") or ""),
        total_score=_as_number(data.get("total_score")),
        summary=str(data.get("summary") or ""),
        questions=[],
    )


class OpenAICompatibleProvider(AIProvider):
    def __init__(self, api_key: str | None, model: str, base_url: str) -> None:
        self.api_key = (api_key or "").strip() or None
        self.model = model
        self.base_url = base_url.rstrip("/")

    def _headers(self) -> dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        return headers

    def _chat(self, messages: list[dict[str, Any]], max_tokens: int = 2048) -> str:
        payload: dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "max_tokens": max_tokens,
        }
        response = httpx.post(
            f"{self.base_url}/chat/completions",
            headers=self._headers(),
            json=payload,
            timeout=180,
        )
        response.raise_for_status()
        data = response.json()
        try:
            return data["choices"][0]["message"]["content"] or ""
        except (KeyError, IndexError, TypeError) as exc:
            raise RuntimeError(f"Unexpected AI response: {data}") from exc

    def analyze_reference(
        self, document_text_or_uri: str, instructions: str | None = None
    ) -> CorrectionReference:
        # The evaluation is based on the uploaded file itself. Keep a pointer
        # to the official correction so the correction call can send both
        # documents to the AI.
        _read_document(document_text_or_uri)
        return CorrectionReference(exam_id="", reference_uri=document_text_or_uri)

    def correct_submission(
        self,
        submission_uri: str,
        reference: CorrectionReference,
        instructions: str | None = None,
    ) -> ExamCorrectionResult:
        if not reference.reference_uri:
            raise RuntimeError("The official correction file is not available")

        content: list[dict[str, Any]] = [
            {"type": "text", "text": _grading_prompt(reference, instructions)},
            {"type": "text", "text": "Official correction:"},
            *_openai_image_blocks(reference.reference_uri),
            {"type": "text", "text": "Student submission:"},
            *_openai_image_blocks(submission_uri),
        ]
        raw = self._chat([{"role": "user", "content": content}], max_tokens=2048)
        return _correction_result(_parse_json_object(raw))


class OpenAIProvider(OpenAICompatibleProvider):
    def __init__(self) -> None:
        super().__init__(
            api_key=os.getenv("OPENAI_API_KEY"),
            model=str(os.getenv("AI_MODEL") or os.getenv("OPENAI_MODEL", "gpt-4o")),
            base_url=os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1"),
        )


class OllamaProvider(OpenAICompatibleProvider):
    def __init__(self) -> None:
        super().__init__(
            api_key=os.getenv("OLLAMA_API_KEY"),
            model=str(os.getenv("AI_MODEL") or os.getenv("OLLAMA_MODEL", "llava")),
            base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1"),
        )


class KiloProvider(OpenAICompatibleProvider):
    def __init__(self) -> None:
        super().__init__(
            api_key=os.getenv("KILO_API_KEY"),
            model=str(os.getenv("AI_MODEL") or os.getenv("KILO_MODEL", "kilo-auto/small")),
            base_url=os.getenv(
                "KILO_BASE_URL", "https://api.kilo.ai/api/gateway"
            ),
        )


class ClaudeProvider(AIProvider):
    def __init__(self) -> None:
        self.api_key = os.getenv("ANTHROPIC_API_KEY")
        self.model = str(
            os.getenv("AI_MODEL") or os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-5")
        )
        self.base_url = os.getenv(
            "ANTHROPIC_BASE_URL", "https://api.anthropic.com/v1"
        )

    def _headers(self) -> dict[str, str]:
        return {
            "x-api-key": self.api_key or "",
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }

    def _chat(self, messages: list[dict[str, Any]], max_tokens: int = 4096) -> str:
        if not self.api_key:
            raise RuntimeError("ANTHROPIC_API_KEY is not set")
        payload = {
            "model": self.model,
            "max_tokens": max_tokens,
            "messages": messages,
        }
        response = httpx.post(
            f"{self.base_url}/messages",
            headers=self._headers(),
            json=payload,
            timeout=180,
        )
        response.raise_for_status()
        data = response.json()
        return data["content"][0]["text"]

    def analyze_reference(
        self, document_text_or_uri: str, instructions: str | None = None
    ) -> CorrectionReference:
        _read_document(document_text_or_uri)
        return CorrectionReference(exam_id="", reference_uri=document_text_or_uri)

    def correct_submission(
        self,
        submission_uri: str,
        reference: CorrectionReference,
        instructions: str | None = None,
    ) -> ExamCorrectionResult:
        if not reference.reference_uri:
            raise RuntimeError("The official correction file is not available")

        content: list[dict[str, Any]] = [
            {"type": "text", "text": _grading_prompt(reference, instructions)},
            {"type": "text", "text": "Official correction:"},
            *_claude_image_blocks(reference.reference_uri),
            {"type": "text", "text": "Student submission:"},
            *_claude_image_blocks(submission_uri),
        ]
        raw = self._chat([{"role": "user", "content": content}], max_tokens=4096)
        return _correction_result(_parse_json_object(raw))
