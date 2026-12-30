import asyncio
import logging
import os
import re
from datetime import datetime

import httpx

from ai_engine.schemas.discovery import NormalizedOpportunity
from ai_engine.services.discovery.sources.base import (
    BaseJobSource,
    clean_html,
    is_http_url,
)

logger = logging.getLogger(__name__)

RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}
MAX_RETRIES = 2


def _parse_retry_after(header_value: str | None, attempt: int) -> float:
    if header_value:
        try:
            return min(max(float(header_value.strip()), 0.5), 10.0)
        except ValueError:
            pass
    return min(0.75 * (2**attempt), 6.0)


def _normalize_adzuna_location(location: str) -> tuple[bool, str]:
    """Return (is_remote, cleaned_where) for Adzuna search parameters."""
    tokens = [
        part.strip()
        for part in re.split(r"[/,|]+", location or "")
        if part.strip()
    ]
    is_remote = any(t.casefold() == "remote" for t in tokens)
    country_tokens = {"remote", "india", "in", "us", "usa", "uk", "gb"}
    place_tokens = [t for t in tokens if t.casefold() not in country_tokens]
    return is_remote, ", ".join(place_tokens)


class AdzunaSource(BaseJobSource):
    name = "adzuna"

    def __init__(self):
        self.app_id = os.getenv("ADZUNA_APP_ID", "").strip()
        self.app_key = os.getenv("ADZUNA_APP_KEY", "").strip()
        self.country = os.getenv("ADZUNA_COUNTRY", "in").strip().lower()

    def is_configured(self) -> bool:
        return bool(self.app_id and self.app_key)

    async def search(
        self,
        client: httpx.AsyncClient,
        query: str,
        location: str,
        limit: int = 20,
    ) -> list[NormalizedOpportunity]:
        if not re.fullmatch(r"[a-z]{2}", self.country):
            raise ValueError("ADZUNA_COUNTRY must be a two-letter country code.")

        is_remote, where_place = _normalize_adzuna_location(location)
        params = {
            "app_id": self.app_id,
            "app_key": self.app_key,
            "what": f"{query} remote".strip() if is_remote else query,
            "results_per_page": min(max(limit, 1), 50),
        }
        if where_place:
            params["where"] = where_place

        url = f"https://api.adzuna.com/v1/api/jobs/{self.country}/search/1"
        response: httpx.Response | None = None
        for attempt in range(MAX_RETRIES + 1):
            response = await client.get(
                url,
                params=params,
                headers={"Accept": "application/json"},
                timeout=12.0,
            )
            if response.status_code in RETRYABLE_STATUS_CODES and attempt < MAX_RETRIES:
                delay = _parse_retry_after(response.headers.get("Retry-After"), attempt)
                logger.warning(
                    "Adzuna returned HTTP %s for query %r; retrying in %.2fs.",
                    response.status_code,
                    query,
                    delay,
                )
                await asyncio.sleep(delay)
                continue
            break

        assert response is not None
        if response.is_error:
            safe_snippet = clean_html(response.text)[:200]
            logger.warning(
                "Adzuna HTTP %s for query %r: %s",
                response.status_code,
                query,
                safe_snippet,
            )
            response.raise_for_status()

        payload = response.json()
        if not isinstance(payload, dict) or not isinstance(payload.get("results"), list):
            raise ValueError("Adzuna returned an invalid results payload.")

        results: list[NormalizedOpportunity] = []
        for item in payload["results"]:
            if not isinstance(item, dict):
                continue
            title = clean_html(item.get("title", ""))
            created_at = None
            created = item.get("created")
            if isinstance(created, str) and created:
                try:
                    created_at = datetime.fromisoformat(
                        created.replace("Z", "+00:00")
                    )
                except ValueError:
                    logger.debug("Ignoring invalid Adzuna created timestamp.")

            apply_url = item.get("redirect_url", "")
            if not isinstance(apply_url, str) or not is_http_url(apply_url):
                continue
            company = item.get("company")
            if not isinstance(company, dict):
                company = {}
            location_data = item.get("location")
            if not isinstance(location_data, dict):
                location_data = {}
            results.append(
                NormalizedOpportunity(
                    source="adzuna",
                    external_id=f"adz_{item.get('id', '')}",
                    company_name=company.get("display_name") or "Unknown Company",
                    role_title=title,
                    location=location_data.get("display_name") or location,
                    job_type=(
                        "internship"
                        if "intern" in title.casefold()
                        else (item.get("contract_time") or "unknown")
                    ),
                    description=clean_html(item.get("description", ""))[:2500],
                    apply_url=apply_url,
                    posted_at=created_at,
                )
            )
        return results[:limit]
