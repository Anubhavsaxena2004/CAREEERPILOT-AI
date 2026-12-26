"""Recognise the hiring platform behind an application link and read its public job data.

Greenhouse and Lever only accept applications through their APIs with a key that belongs to the
employer, so these functions read postings and never submit anything.
"""

import re
from dataclasses import dataclass
from urllib.parse import parse_qs, urlparse

import httpx

LEVER_API_HOSTS = {"jobs.lever.co": "api.lever.co", "jobs.eu.lever.co": "api.eu.lever.co"}
SIGN_IN_SITES = {
    "linkedin.com": "linkedin",
    "indeed.com": "indeed",
    "myworkdayjobs.com": "workday",
}
SAFE_ID = re.compile(r"[A-Za-z0-9_-]+")


@dataclass(frozen=True)
class JobLink:
    platform: str = "external"
    api_url: str = ""
    # True when the Greenhouse board name was guessed from the company's own domain.
    guessed: bool = False


def _is_site(host: str, site: str) -> bool:
    return host == site or host.endswith(f".{site}")


def _greenhouse_link(board: str, job_id: str, guessed: bool = False) -> JobLink:
    if not (SAFE_ID.fullmatch(board) and SAFE_ID.fullmatch(job_id)):
        return JobLink("greenhouse")
    api_url = f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs/{job_id}?questions=true"
    return JobLink("greenhouse", api_url, guessed)


def detect_job_link(url: str) -> JobLink:
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    path = [part for part in parsed.path.split("/") if part]
    query = {name: values[0] for name, values in parse_qs(parsed.query).items()}

    if _is_site(host, "greenhouse.io"):
        if "for" in query and "token" in query:
            return _greenhouse_link(query["for"], query["token"])
        if len(path) >= 3 and path[1] == "jobs":
            return _greenhouse_link(path[0], path[2])
        return JobLink("greenhouse")
    if "gh_jid" in query and "." in host:
        # A company careers page built on Greenhouse. Boards are usually named after the domain.
        return _greenhouse_link(host.split(".")[-2], query["gh_jid"], guessed=True)
    if host in LEVER_API_HOSTS:
        if len(path) >= 2 and SAFE_ID.fullmatch(path[0]) and SAFE_ID.fullmatch(path[1]):
            return JobLink("lever", f"https://{LEVER_API_HOSTS[host]}/v0/postings/{path[0]}/{path[1]}")
        return JobLink("lever")
    for site, platform in SIGN_IN_SITES.items():
        if _is_site(host, site):
            return JobLink(platform)
    return JobLink()


async def fetch_job(client: httpx.AsyncClient, link: JobLink) -> dict | None:
    """Return the public job data, or None when the platform has no such job."""
    response = await client.get(link.api_url)
    if response.status_code == 404:
        return None
    response.raise_for_status()
    job = response.json()
    if not isinstance(job, dict):
        raise ValueError("The platform returned an invalid job payload.")
    return job
