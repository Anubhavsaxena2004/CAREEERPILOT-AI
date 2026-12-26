"""Convert profile entries between one-line strings and stored records.

The agents describe a project or job as one line of text. The backend's
CandidateProfile stores records such as {"name": ..., "summary": ...}.
"""

import re

from ai_engine.schemas.discovery import CandidateProfile

_DETAILS = re.compile(r"\s+[-–—|]\s+|:\s+")
_EMPLOYER = re.compile(r"\s+(?:at|@)\s+", re.IGNORECASE)


def _split(pattern: re.Pattern[str], text: str) -> tuple[str, str]:
    head, *rest = pattern.split(text.strip(), maxsplit=1)
    return head.strip(), rest[0].strip() if rest else ""


def project_record(line: str) -> dict:
    name, summary = _split(_DETAILS, line)
    return {"name": name, "summary": summary}


def experience_record(line: str) -> dict:
    title, description = _split(_DETAILS, line)
    role, organization = _split(_EMPLOYER, title)
    return {"role": role, "organization": organization, "description": description}


def education_record(line: str) -> dict:
    degree, details = _split(_DETAILS, line)
    return {"degree": degree, "institution": "", "details": details}


def entry_text(entry: object) -> str:
    """Flatten a stored record to one line. Plain strings pass through."""
    if not isinstance(entry, dict):
        return str(entry).strip()
    values = (
        ", ".join(str(item) for item in value) if isinstance(value, list) else str(value or "")
        for value in entry.values()
    )
    return " - ".join(value.strip() for value in values if value.strip())


def candidate_from_record(profile: dict | None) -> CandidateProfile:
    """Build the agents' CandidateProfile from the backend's profile dictionary."""
    profile = profile or {}
    return CandidateProfile(
        name=str(profile.get("name") or "").strip(),
        skills=[str(skill).strip() for skill in profile.get("skills") or [] if str(skill).strip()],
        education=" | ".join(entry_text(item) for item in profile.get("education") or []),
        projects=[entry_text(item) for item in profile.get("projects") or []],
        experience=[entry_text(item) for item in profile.get("experience") or []],
    )
