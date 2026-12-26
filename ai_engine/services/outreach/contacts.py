import os
from urllib.parse import urlparse

import httpx

from ai_engine.schemas.outreach import OutreachContact

# Website addresses such as about.gitlab.com, where the email domain is gitlab.com.
WEB_ONLY_PREFIXES = ("www.", "about.", "careers.", "jobs.")
MAX_CONTACTS = 3


def _email_domain(website: str) -> str:
    host = (urlparse(website).hostname or "").lower()
    for prefix in WEB_ONLY_PREFIXES:
        host = host.removeprefix(prefix)
    return host


class HunterContactFinder:
    """Optional Hunter.io lookup of a company's hiring contacts."""

    name = "hunter"

    def __init__(self, api_key: str | None = None):
        self.api_key = (api_key if api_key is not None else os.getenv("HUNTER_API_KEY", "")).strip()

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def find(
        self,
        client: httpx.AsyncClient,
        company_name: str,
        website: str,
    ) -> list[OutreachContact]:
        """Return the HR contacts Hunter is most confident about."""
        domain = _email_domain(website)
        response = await client.get(
            "https://api.hunter.io/v2/domain-search",
            headers={"X-API-KEY": self.api_key},
            params={"department": "hr", **({"domain": domain} if domain else {"company": company_name})},
        )
        response.raise_for_status()
        contacts = [
            OutreachContact(
                email=item["value"],
                name=" ".join(filter(None, (item.get("first_name"), item.get("last_name")))),
                position=item.get("position") or "",
                confidence=item.get("confidence") or 0,
            )
            for item in response.json()["data"]["emails"]
        ]
        contacts.sort(key=lambda contact: contact.confidence, reverse=True)
        return contacts[:MAX_CONTACTS]
