import asyncio
import logging
import re

import httpx

from ai_engine.schemas.discovery import (
    CandidateProfile,
    DiscoveryInput,
    DiscoveryMeta,
    DiscoveryOutput,
    NormalizedOpportunity,
    SourceError,
)
from ai_engine.services.discovery.cache import DiscoveryCache
from ai_engine.services.discovery.dedup import deduplicate_opportunities
from ai_engine.services.discovery.filter import filter_and_rank
from ai_engine.services.discovery.query_builder import build_search_queries
from ai_engine.services.discovery.sources.adzuna import AdzunaSource
from ai_engine.services.discovery.sources.base import BaseJobSource, ProviderUnavailable
from ai_engine.services.discovery.sources.greenhouse import GreenhouseSource
from ai_engine.services.discovery.sources.jooble import JoobleSource

logger = logging.getLogger(__name__)


async def run_discovery(
    request: DiscoveryInput,
    sources: list[BaseJobSource] | None = None,
) -> DiscoveryOutput:
    configured_sources = sources if sources is not None else [
        GreenhouseSource(),
        AdzunaSource(),
        JoobleSource(),
    ]
    active_sources = [source for source in configured_sources if source.is_configured()]
    queries = build_search_queries(request)
    cache = DiscoveryCache()
    errors: list[SourceError] = []
    raw_opportunities: list[NormalizedOpportunity] = []
    cache_hits = 0
    if not active_sources:
        return DiscoveryOutput(
            status="failed",
            meta=DiscoveryMeta(
                queries_executed=queries,
                errors=[
                    SourceError(
                        source="discovery",
                        query="",
                        error="No job providers are configured.",
                    )
                ],
            ),
        )

    async def fetch_one(
        client: httpx.AsyncClient,
        source: BaseJobSource,
        query: str,
    ) -> list[NormalizedOpportunity]:
        nonlocal cache_hits
        cache_key = cache.make_key(
            source.name,
            query,
            request.location,
            remote_ok=request.remote_ok,
        )
        cached = await cache.get(cache_key)
        if cached is not None:
            cache_hits += 1
            return [NormalizedOpportunity.model_validate(item) for item in cached]

        try:
            if isinstance(source, GreenhouseSource):
                items = await source.search(
                    client,
                    query=query,
                    location=request.location,
                    limit=25,
                    remote_ok=request.remote_ok,
                )
            else:
                items = await source.search(
                    client,
                    query=query,
                    location=request.location,
                    limit=25,
                )
        except httpx.HTTPStatusError as exc:
            status_code = exc.response.status_code
            logger.warning(
                "Job source %s failed for query %r (HTTP %s).",
                source.name,
                query,
                status_code,
            )
            errors.append(
                SourceError(
                    source=source.name,
                    query=query,
                    error=f"Provider returned HTTP {status_code}.",
                )
            )
            return []
        except (
            httpx.HTTPError,
            ProviderUnavailable,
            ValueError,
            KeyError,
            TypeError,
        ) as exc:
            logger.warning(
                "Job source %s failed for query %r (%s).",
                source.name,
                query,
                type(exc).__name__,
            )
            errors.append(
                SourceError(
                    source=source.name,
                    query=query,
                    error=f"Provider request failed ({type(exc).__name__}).",
                )
            )
            return []

        await cache.set(cache_key, [item.model_dump(mode="json") for item in items])
        return items

    timeout = httpx.Timeout(12.0, connect=5.0)
    limits = httpx.Limits(max_connections=12, max_keepalive_connections=6)
    async with httpx.AsyncClient(
        follow_redirects=True,
        timeout=timeout,
        limits=limits,
    ) as client:
        batches = await asyncio.gather(
            *(
                fetch_one(client, source, query)
                for source in active_sources
                for query in queries
            )
        )

    for batch in batches:
        raw_opportunities.extend(batch)

    deduped = deduplicate_opportunities(raw_opportunities)
    ranked = filter_and_rank(
        deduped,
        profile=request.candidate_profile,
        preferred_roles=request.preferred_roles,
        max_results=request.max_results,
        remote_ok=request.remote_ok,
    )
    status = (
        "failed" if not ranked and errors
        else "partial_success" if errors
        else "success"
    )

    return DiscoveryOutput(
        status=status,
        meta=DiscoveryMeta(
            queries_executed=queries,
            sources_used=[source.name for source in active_sources],
            raw_count=len(raw_opportunities),
            deduped_count=len(deduped),
            filtered_count=len(ranked),
            cache_hits=cache_hits,
            errors=errors,
        ),
        opportunities=ranked,
    )


async def discovery_node(state: dict) -> dict:
    """Run discovery as a LangGraph-compatible node."""
    request = DiscoveryInput.model_validate(state)
    result = await run_discovery(request)
    return {
        "discovered_opportunities": [
            opportunity.model_dump(mode="json")
            for opportunity in result.opportunities
        ],
        "discovery_meta": result.meta.model_dump(mode="json"),
        "discovery_status": result.status,
    }


def _search_location(location: str) -> str:
    """Reduce a profile location to one place name: "Remote / India" -> "India"."""
    place = re.sub(r"\bremote\b", "", location, flags=re.IGNORECASE).strip(" ()/|,;-")
    return place or location.strip()


class DiscoveryAgent:
    """Blocking interface to run_discovery for the Django backend and orchestrator."""

    SOURCE_NAMES = (GreenhouseSource.name, AdzunaSource.name, JoobleSource.name)

    def __init__(self, sources: list[BaseJobSource] | None = None):
        self._sources = sources

    def plan(self, preferred_roles: list[str], skills: list[str], location: str = "") -> dict:
        """Validate and clean the search terms without calling any provider."""
        if not isinstance(preferred_roles, list):
            raise ValueError("preferred_roles must be a list of strings.")
        if not isinstance(skills, list):
            raise ValueError("skills must be a list of strings.")
        if not isinstance(location, str):
            raise ValueError("location must be a string.")
        return {
            "roles": [str(role).strip() for role in preferred_roles if str(role).strip()],
            "skills": [str(skill).strip() for skill in skills if str(skill).strip()],
            "location": location.strip(),
        }

    def run(
        self,
        preferred_roles: list[str],
        skills: list[str],
        location: str = "",
        sources: list[str] | None = None,
        max_results: int = 25,
    ) -> dict:
        """Search the named providers, or every provider when sources is None."""
        query_params = self.plan(preferred_roles, skills, location)
        available = (
            self._sources
            if self._sources is not None
            else [GreenhouseSource(), AdzunaSource(), JoobleSource()]
        )
        selected = [source for source in available if sources is None or source.name in sources]
        output = asyncio.run(
            run_discovery(
                DiscoveryInput(
                    candidate_profile=CandidateProfile(skills=query_params["skills"]),
                    preferred_roles=query_params["roles"],
                    location=_search_location(location),
                    max_results=max_results,
                ),
                sources=selected,
            )
        )

        provider_errors = {
            source.name: "Not configured. Add its API key to .env."
            for source in selected
            if not source.is_configured()
        }
        provider_errors.update(
            {error.source: error.error for error in output.meta.errors if error.source != "discovery"}
        )
        return {
            "status": "failed" if output.status == "failed" else "completed",
            "query_params": query_params,
            "opportunities": [self._to_listing(item) for item in output.opportunities],
            "total_found": len(output.opportunities),
            "provider_errors": provider_errors,
        }

    @staticmethod
    def _to_listing(item: NormalizedOpportunity) -> dict:
        """Use the same keys as the providers in backend/opportunities/providers.py."""
        return {
            "company_name": item.company_name,
            "company_website": item.company_website or "",
            "role": item.role_title,
            "description": item.description,
            "location": item.location,
            "requirements": item.requirements,
            "application_url": item.apply_url,
            "source": item.source,
            "is_sample": False,
        }
