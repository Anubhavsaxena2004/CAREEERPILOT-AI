import asyncio
import logging

import httpx

from ai_engine.schemas.application import ApplicationInput, ApplicationOutput
from ai_engine.services.application.form import build_form_fields, collect_facts
from ai_engine.services.application.platforms import detect_job_link, fetch_job

logger = logging.getLogger(__name__)

BASIC_DETAILS_ONLY = "so only your basic details are listed here."


async def run_application(
    request: ApplicationInput,
    transport: httpx.AsyncBaseTransport | None = None,
) -> ApplicationOutput:
    """Read a job's public application form and fill in the known facts. Never submits it."""
    link = detect_job_link(request.application_url)
    output = ApplicationOutput(platform=link.platform, application_url=request.application_url)

    if not link.api_url:
        if link.platform in ("linkedin", "indeed", "workday"):
            site = "LinkedIn" if link.platform == "linkedin" else link.platform.capitalize()
            output.notes.append(f"{site} usually asks you to sign in before you can apply.")
        output.notes.append(f"This site does not share its form, {BASIC_DETAILS_ONLY}")
        return output

    site = link.platform.capitalize()
    try:
        timeout = httpx.Timeout(10.0, connect=5.0)
        async with httpx.AsyncClient(timeout=timeout, transport=transport) as client:
            job = await fetch_job(client, link)
        if job is None and not link.guessed:
            output.job_open = False
            output.notes.append(f"{site} no longer lists this job. Check the page before you apply.")
        elif job is None:
            output.notes.append(f"The form could not be found, {BASIC_DETAILS_ONLY}")
        elif link.platform == "lever":
            output.job_open = True
            output.job_title = job["text"]
            output.application_url = job["applyUrl"]
            output.notes.append(f"Lever does not share its form questions, {BASIC_DETAILS_ONLY}")
        else:
            output.job_open = True
            output.job_title = job["title"]
            output.form_fields = build_form_fields(job["questions"], request.applicant)
            if job.get("compliance") or job.get("demographic_questions"):
                output.notes.append(
                    "The form also has voluntary equal-opportunity questions, which are yours to answer."
                )
    except (httpx.HTTPError, KeyError, TypeError, ValueError) as exc:
        logger.warning("Could not read a %s form (%s).", link.platform, type(exc).__name__)
        output.status = "partial_success"
        output.notes.append(f"The form could not be read just now, {BASIC_DETAILS_ONLY}")
    return output


async def application_node(state: dict) -> dict:
    """Prepare an application as a LangGraph-compatible node, using profile_node's result."""
    request = ApplicationInput(
        application_url=state["application_url"],
        applicant=collect_facts(
            state.get("candidate_profile") or {}, state.get("extracted_resume_text") or ""
        ),
    )
    result = await run_application(request)
    return {
        "application_form": result.model_dump(mode="json", exclude={"status", "agent_name"}),
        "application_status": result.status,
    }


class ApplicationAgent:
    """Blocking interface to run_application for the Django backend and orchestrator."""

    def run(self, application_url: str, candidate_profile: dict) -> dict:
        """candidate_profile may include "resume_text" to find a phone number and profile links."""
        if not isinstance(application_url, str) or not application_url.strip():
            raise ValueError("application_url must be a non-empty string.")
        clean_url = application_url.strip()
        if not clean_url.startswith(("http://", "https://")):
            raise ValueError("application_url must start with http:// or https://.")
        if not isinstance(candidate_profile, dict):
            raise ValueError("candidate_profile must be a dictionary.")

        facts = collect_facts(candidate_profile, str(candidate_profile.get("resume_text") or ""))
        output = asyncio.run(
            run_application(ApplicationInput(application_url=clean_url, applicant=facts))
        )
        return {
            "status": "ready_for_review",
            "application_url": output.application_url,
            "platform": output.platform,
            "job_title": output.job_title,
            "job_open": output.job_open,
            "field_mapping": {
                "full_name": facts.name,
                "email": facts.email,
                "phone": facts.phone,
                "linkedin_url": facts.linkedin_url,
                "github_url": facts.github_url,
                "skills": candidate_profile.get("skills", []),
                "preferred_location": str(candidate_profile.get("preferred_location") or "").strip(),
            },
            "form_fields": [field.model_dump() for field in output.form_fields],
            "missing_required": [
                field.label
                for field in output.form_fields
                if field.required and field.status == "needs_answer"
            ],
            "notes": output.notes,
            "requires_user_review": True,
            "automation_status": "form_read" if output.form_fields else "mapped_only",
        }
