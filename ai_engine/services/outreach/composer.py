"""Choose what an outreach email should mention, and write it without an LLM."""

import re
import textwrap

from ai_engine.schemas.outreach import EmailFacts, OutreachInput
from ai_engine.services.profile.entries import project_record
from ai_engine.services.research.analyzer import extract_skills_from_text

MAX_SKILLS = 6


def _skill_names(text: str, known: list[str]) -> set[str]:
    return {name.casefold() for name in extract_skills_from_text(text, extra_skills=known)}


def _clean_summary(summary: str) -> str:
    """Remove what the backend adds around a stored company overview."""
    text = re.sub(r"^\[[^\]]*\]\s*", "", summary.strip())
    text = text.split(" | Detected technologies:")[0]
    # The research agent's wording when it found nothing to say.
    return "" if "Limited public information was retrieved" in text else text


def _first_sentence(text: str) -> str:
    return re.split(r"(?<=[.!?])\s+", text.strip(), maxsplit=1)[0].rstrip(".!? ")


def select_facts(request: OutreachInput) -> EmailFacts:
    """Pick the skills and project that fit what the role or company asks for."""
    candidate = request.candidate_profile
    targets = request.target_skills or extract_skills_from_text(request.company_summary)
    wanted = _skill_names(", ".join(targets), targets)

    # Sorting is stable, so the candidate's own order decides between equal matches.
    skills = sorted(candidate.skills, key=lambda skill: not _skill_names(skill, [skill]) & wanted)
    project = max(
        candidate.projects,
        key=lambda text: len(_skill_names(text, targets) & wanted),
        default="",
    )
    return EmailFacts(
        candidate_name=candidate.name.strip() or "Candidate",
        company=request.company_name.strip(),
        role=request.job_title.strip() or "an internship or entry-level role",
        company_summary=_clean_summary(request.company_summary)[:600],
        skills=skills[:MAX_SKILLS],
        project=project,
        experience=candidate.experience[:2],
        education=candidate.education,
    )


def compose_email(facts: EmailFacts) -> str:
    """Write the email from a fixed template."""
    role = facts.role if facts.role.startswith(("a ", "an ")) else f"the {facts.role} role"
    intro = (
        f"My name is {facts.candidate_name}, and I am excited to reach out regarding "
        f"{role} at {facts.company}."
    )
    # Stored summaries read "page title — overview". Skip lists of facts: they are not sentences.
    overview = _first_sentence(facts.company_summary.split(" — ", 1)[-1])
    if len(overview.split()) > 3 and "|" not in overview:
        overview = textwrap.shorten(overview, width=180, placeholder="...")
        intro += f" I came across your work ({overview}) and would love to contribute."

    background = f"My core technical skills include {', '.join(facts.skills) or 'software development'}."
    if facts.project:
        record = project_record(facts.project)
        summary = _first_sentence(record["summary"].split(" - ")[0])
        built = f"{record['name']} ({summary})" if summary else record["name"]
        background += f" Recently, I built {built}, which strengthened my hands-on engineering experience."

    return "\n\n".join(
        [
            f"Hi {facts.company} Team,",
            intro,
            background,
            "I would appreciate the chance to connect or share my resume. Thank you for your time!",
            f"Best regards,\n{facts.candidate_name}",
        ]
    )
