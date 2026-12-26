"""Fill an application form from what the user has told us."""

import re

from ai_engine.schemas.application import ApplicantFacts, FormField
from ai_engine.services.profile.heuristic_parser import heuristic_extract_profile

LINKEDIN = re.compile(r"linkedin\.com/in/[\w%-]+", re.IGNORECASE)
# Only a bare profile link: github.com/someone/project may belong to someone else.
GITHUB = re.compile(r"github\.com/[\w-]+(?![\w/-])", re.IGNORECASE)
FIELD_TYPES = {
    "input_text": "text",
    "textarea": "long_text",
    "multi_value_single_select": "choice",
    "multi_value_multi_select": "choice",
    "input_file": "file",
}
# Longer lists, such as countries, are easier to answer on the form itself.
MAX_OPTIONS = 12


def _find_link(pattern: re.Pattern[str], text: str) -> str:
    match = pattern.search(text)
    return f"https://{match.group()}" if match else ""


def collect_facts(profile: dict, resume_text: str = "") -> ApplicantFacts:
    """Combine the user's profile with the contact details on their resume."""
    phone = str(profile.get("phone") or "").strip()
    if not phone and resume_text.strip():
        phone = heuristic_extract_profile(resume_text).phone
    return ApplicantFacts(
        name=str(profile.get("name") or "").strip(),
        email=str(profile.get("email") or "").strip(),
        phone=phone,
        linkedin_url=_find_link(LINKEDIN, resume_text),
        github_url=_find_link(GITHUB, resume_text),
    )


def _known_answer(name: str, label: str, field_type: str, facts: ApplicantFacts) -> str:
    """Return an answer only for plain facts. Anything that needs a decision is the user's."""
    first_name, _, last_name = facts.name.partition(" ")
    standard = {
        "first_name": first_name,
        "last_name": last_name.strip(),
        "email": facts.email,
        "phone": facts.phone,
    }
    if name in standard:
        return standard[name]
    if field_type == "text" and "linkedin" in label.casefold():
        return facts.linkedin_url
    if field_type == "text" and "github" in label.casefold():
        return facts.github_url
    return ""


def build_form_fields(questions: list[dict], facts: ApplicantFacts) -> list[FormField]:
    """Turn Greenhouse questions into fields, marking which ones the user must answer."""
    fields: list[FormField] = []
    for question in questions:
        inputs = [item for item in question["fields"] if item["type"] in FIELD_TYPES]
        if not inputs:
            continue
        # Resumes can be attached or pasted as text. Prefer the attachment.
        chosen = next((item for item in inputs if item["type"] == "input_file"), inputs[0])
        field_type = FIELD_TYPES[chosen["type"]]
        label = " ".join(question["label"].split())
        options = [str(option["label"]) for option in chosen.get("values") or []]
        value = _known_answer(chosen["name"], label, field_type, facts)
        fields.append(
            FormField(
                label=label,
                type=field_type,
                required=bool(question.get("required")),
                options=options if len(options) <= MAX_OPTIONS else [],
                value=value,
                status="filled" if value else "attach" if field_type == "file" else "needs_answer",
            )
        )
    return fields
