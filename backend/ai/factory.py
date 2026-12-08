"""AI provider factory."""

from __future__ import annotations

import os

from backend.ai.provider import AIProvider
from backend.ai.providers import (
    ClaudeProvider,
    KiloProvider,
    OllamaProvider,
    OpenAIProvider,
)


def get_ai_provider() -> AIProvider:
    provider_name = os.getenv("AI_PROVIDER", "kilo").lower()
    if provider_name == "openai":
        return OpenAIProvider()
    if provider_name == "claude":
        return ClaudeProvider()
    if provider_name == "ollama":
        return OllamaProvider()
    if provider_name == "kilo":
        return KiloProvider()
    raise ValueError(f"Unsupported AI provider: {provider_name}")
