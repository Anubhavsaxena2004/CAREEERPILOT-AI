import json
import os
import re

import httpx

from ai_engine.prompts.outreach import OUTREACH_EMAIL_PROMPT
from ai_engine.schemas.outreach import EmailFacts
from ai_engine.services.research.analyzer import CANONICAL_SKILL_NAMES, extract_skills_from_text

PLACEHOLDER = re.compile(r"\[[^\]\n]+\]|\{[^}\n]+\}|<[^>\n]+>")


class DraftRejected(Exception):
    """Raised when a generated email is unusable or claims something the facts do not."""


def _find_problem(body: str, facts: EmailFacts) -> str:
    if facts.candidate_name not in body or facts.company not in body:
        return "it left out the candidate's or company's name"
    if PLACEHOLDER.search(body):
        return "it contained an unfilled placeholder"
    known = set(extract_skills_from_text(facts.model_dump_json(), extra_skills=facts.skills))
    # Matching the exact capitals keeps "the rest of" from counting as REST.
    invented = [
        name
        for name in CANONICAL_SKILL_NAMES.values()
        if name not in known and re.search(rf"(?<!\w){re.escape(name)}(?!\w)", body)
    ]
    return f"it mentioned {', '.join(invented)} without any basis" if invented else ""


class GeminiEmailWriter:
    """Optional Gemini writer using plain httpx."""

    name = "gemini"

    def __init__(self, api_key: str | None = None, model: str | None = None):
        self.api_key = (api_key if api_key is not None else os.getenv("GEMINI_API_KEY", "")).strip()
        self.model = (model or os.getenv("GEMINI_MODEL", "gemini-2.5-flash")).strip()

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def write(self, client: httpx.AsyncClient, facts: EmailFacts) -> str:
        """Return an email body that passed the checks, or raise DraftRejected."""
        response = await client.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent",
            headers={"x-goog-api-key": self.api_key},
            json={
                "contents": [
                    {"parts": [{"text": f"{OUTREACH_EMAIL_PROMPT}\n\nDATA:\n{facts.model_dump_json()}"}]}
                ],
                "generationConfig": {
                    "temperature": 0.4,
                    "responseMimeType": "application/json",
                },
            },
        )
        response.raise_for_status()
        try:
            text = response.json()["candidates"][0]["content"]["parts"][0]["text"]
            body = json.loads(text)["body"].strip()
        except (AttributeError, IndexError, KeyError, TypeError, ValueError) as exc:
            raise DraftRejected("the response was not in the expected format") from exc

        problem = _find_problem(body, facts)
        if problem:
            raise DraftRejected(problem)
        return body
