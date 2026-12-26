import asyncio
import logging

import httpx

from ai_engine.schemas.outreach import (
    OutreachContact,
    OutreachInput,
    OutreachMeta,
    OutreachOutput,
)
from ai_engine.schemas.research import SourceError
from ai_engine.services.outreach.composer import compose_email, select_facts
from ai_engine.services.outreach.contacts import HunterContactFinder
from ai_engine.services.outreach.writer import DraftRejected, GeminiEmailWriter
from ai_engine.services.profile.entries import candidate_from_record
from ai_engine.services.research.cache import ResearchCache

logger = logging.getLogger(__name__)


async def run_outreach(
    request: OutreachInput,
    writer: GeminiEmailWriter | None = None,
    contact_finder: HunterContactFinder | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> OutreachOutput:
    """Draft a personalised email for the user to approve. Nothing is ever sent."""
    active_writer = writer if writer is not None else GeminiEmailWriter()
    active_finder = contact_finder if contact_finder is not None else HunterContactFinder()
    facts = select_facts(request)
    errors: list[SourceError] = []

    def record_error(source: str, message: str) -> None:
        logger.warning("Outreach for %s: %s", facts.company, message)
        errors.append(SourceError(source=source, target=facts.company, error=message))

    async def write_body(client: httpx.AsyncClient) -> tuple[str, str]:
        if active_writer.is_configured():
            try:
                return await active_writer.write(client, facts), active_writer.name
            except httpx.HTTPError as exc:
                record_error(active_writer.name, f"Gemini request failed ({type(exc).__name__}); used the template.")
            except DraftRejected as exc:
                record_error(active_writer.name, f"Gemini's draft was not used because {exc}; used the template.")
        return compose_email(facts), "template"

    async def find_contacts(client: httpx.AsyncClient) -> list[OutreachContact]:
        if not active_finder.is_configured():
            return []
        # Hunter charges for each search, and users often regenerate a draft.
        cache = ResearchCache()
        key = cache.make_key("contacts", facts.company, request.company_website)
        cached = await cache.get(key)
        if cached is not None:
            return [OutreachContact.model_validate(item) for item in cached]
        try:
            contacts = await active_finder.find(client, facts.company, request.company_website)
        except (httpx.HTTPError, KeyError, TypeError, ValueError) as exc:
            record_error(active_finder.name, f"Contact lookup failed ({type(exc).__name__}).")
            return []
        await cache.set(key, [contact.model_dump() for contact in contacts])
        return contacts

    timeout = httpx.Timeout(20.0, connect=5.0)
    async with httpx.AsyncClient(timeout=timeout, transport=transport) as http_client:
        (body, method), contacts = await asyncio.gather(
            write_body(http_client), find_contacts(http_client)
        )

    return OutreachOutput(
        status="partial_success" if errors else "success",
        subject=f"Interest in {facts.role} at {facts.company}",
        body=body,
        highlighted_skills=facts.skills,
        highlighted_project=facts.project,
        contacts=contacts,
        meta=OutreachMeta(generation_method=method, errors=errors),
    )


async def outreach_node(state: dict) -> dict:
    """Draft outreach as a LangGraph-compatible node, using research_node's result if present."""
    research = state.get("company_research") or {}
    request = OutreachInput.model_validate(
        {
            "company_website": research.get("website", ""),
            "company_summary": research.get("overview", ""),
            "target_skills": research.get("required_skills", []),
            **{key: value for key, value in state.items() if value is not None},
        }
    )
    result = await run_outreach(request)
    return {
        "outreach_draft": result.model_dump(mode="json", exclude={"meta", "status", "agent_name"}),
        "outreach_meta": result.meta.model_dump(mode="json"),
        "outreach_status": result.status,
    }


class OutreachAgent:
    """Blocking interface to run_outreach for the Django backend and orchestrator."""

    def run(
        self,
        candidate_profile: dict,
        company_info: dict,
        opportunity_role: str = "",
    ) -> dict:
        """company_info needs "name" and may add "website", "description" and "required_skills"."""
        if not isinstance(candidate_profile, dict):
            raise ValueError("candidate_profile must be a dictionary.")
        if not isinstance(company_info, dict):
            raise ValueError("company_info must be a dictionary.")
        company_name = str(company_info.get("name") or "").strip()
        if not company_name:
            raise ValueError('company_info must include a non-empty "name".')

        output = asyncio.run(
            run_outreach(
                OutreachInput(
                    candidate_profile=candidate_from_record(candidate_profile),
                    company_name=company_name,
                    company_website=str(company_info.get("website") or ""),
                    company_summary=str(company_info.get("description") or ""),
                    job_title=opportunity_role,
                    target_skills=[str(item) for item in company_info.get("required_skills") or []],
                )
            )
        )
        return {
            "status": "pending_approval",
            "requires_approval": True,
            "company_name": company_name,
            "subject": output.subject,
            "body": output.body,
            "highlighted_skills": output.highlighted_skills,
            "highlighted_project": output.highlighted_project,
            "contacts": [contact.model_dump() for contact in output.contacts],
            "generation_method": output.meta.generation_method,
            "errors": [error.error for error in output.meta.errors],
        }
