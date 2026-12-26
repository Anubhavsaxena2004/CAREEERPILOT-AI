"""Shared test helper."""

import os
from unittest.mock import patch

PROVIDER_KEYS = (
    "ADZUNA_APP_ID",
    "ADZUNA_APP_KEY",
    "BRAVE_SEARCH_API_KEY",
    "GEMINI_API_KEY",
    "HUNTER_API_KEY",
    "JOOBLE_API_KEY",
    "OPENAI_API_KEY",
    "TAVILY_API_KEY",
)


def without_provider_keys():
    """Blank every provider key, so a developer's real .env never triggers live API calls."""
    return patch.dict(os.environ, {name: "" for name in PROVIDER_KEYS})
