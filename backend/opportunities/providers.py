"""Configurable job-data providers for Opportunity Discovery."""

import os
import re

import requests

KNOWN_TECH_KEYWORDS = (
    'python', 'django', 'flask', 'fastapi', 'react', 'javascript', 'typescript',
    'node.js', 'sql', 'postgresql', 'sqlite', 'docker', 'kubernetes', 'aws',
    'git', 'rest', 'graphql', 'machine learning', 'pytorch', 'tensorflow',
    'html', 'css', 'tailwind',
)

SAMPLE_OPPORTUNITIES = [
    {
        'company_name': 'CareerPilot Demo Labs',
        'company_website': 'https://example.com/careerpilot-demo',
        'role': 'Backend Engineering Intern (Sample)',
        'description': 'Sample internship listing for offline testing: build Python and Django REST APIs.',
        'location': 'Remote',
        'requirements': ['python', 'django', 'sql', 'git'],
        'application_url': 'https://example.com/jobs/backend-intern',
        'source': 'sample',
        'is_sample': True,
    },
    {
        'company_name': 'DataForge Systems (Sample)',
        'company_website': 'https://example.com/dataforge',
        'role': 'Full-Stack Software Intern (Sample)',
        'description': 'Sample internship listing for offline testing: React frontend and Python APIs.',
        'location': 'Remote',
        'requirements': ['python', 'react', 'javascript', 'rest'],
        'application_url': 'https://example.com/jobs/fullstack-intern',
        'source': 'sample',
        'is_sample': True,
    },
]


def extract_keywords_from_text(text: str) -> list[str]:
    """Extract normalized technology keywords from job descriptions."""
    if not text:
        return []
    lowered = text.lower()
    found = []
    for kw in KNOWN_TECH_KEYWORDS:
        pattern = r'(?<!\w)' + re.escape(kw) + r'(?!\w)'
        if re.search(pattern, lowered):
            found.append(kw)
    return found


def _strip_html(raw_html: str) -> str:
    if not raw_html:
        return ''
    text = re.sub(r'<[^>]+>', ' ', raw_html)
    return re.sub(r'\s+', ' ', text).strip()


def fetch_remotive_opportunities(roles: list[str], skills: list[str], limit: int = 10) -> list[dict]:
    """Fetch live remote jobs from Remotive public API."""
    url = os.getenv('REMOTIVE_API_URL', 'https://remotive.com/api/remote-jobs')
    search_term = ' '.join(roles[:1] or skills[:2]).strip()
    params = {'limit': limit}
    if search_term:
        params['search'] = search_term

    response = requests.get(url, params=params, timeout=10)
    response.raise_for_status()
    jobs = response.json().get('jobs', [])[:limit]

    results = []
    for job in jobs:
        description = _strip_html(job.get('description', ''))[:2000]
        tags = [str(t).strip().lower() for t in (job.get('tags') or []) if str(t).strip()]
        reqs = sorted(set(tags) | set(extract_keywords_from_text(description)))
        results.append(
            {
                'company_name': (job.get('company_name') or 'Unknown Company').strip(),
                'company_website': '',
                'role': (job.get('title') or 'Untitled Role').strip(),
                'description': description,
                'location': (job.get('candidate_required_location') or 'Remote').strip(),
                'requirements': reqs,
                'application_url': (job.get('url') or '').strip(),
                'source': 'remotive',
                'is_sample': False,
            }
        )
    return results


def fetch_arbeitnow_opportunities(roles: list[str], skills: list[str], limit: int = 10) -> list[dict]:
    """Fetch live jobs from Arbeitnow public job board API."""
    url = os.getenv('ARBEITNOW_API_URL', 'https://www.arbeitnow.com/api/job-board-api')
    response = requests.get(url, timeout=10)
    response.raise_for_status()
    jobs = response.json().get('data', [])

    terms = [t.lower() for t in (roles + skills) if t.strip()]
    results = []
    for job in jobs:
        title = (job.get('title') or '').strip()
        description = _strip_html(job.get('description', ''))[:2000]
        haystack = f'{title} {description}'.lower()
        if terms and not any(term in haystack for term in terms):
            continue

        tags = [str(t).strip().lower() for t in (job.get('tags') or []) if str(t).strip()]
        reqs = sorted(set(tags) | set(extract_keywords_from_text(description)))
        results.append(
            {
                'company_name': (job.get('company_name') or 'Unknown Company').strip(),
                'company_website': '',
                'role': title or 'Untitled Role',
                'description': description,
                'location': (job.get('location') or 'Remote').strip(),
                'requirements': reqs,
                'application_url': (job.get('url') or '').strip(),
                'source': 'arbeitnow',
                'is_sample': False,
            }
        )
        if len(results) >= limit:
            break
    return results


def fetch_sample_opportunities(roles: list[str], skills: list[str], limit: int = 10) -> list[dict]:
    """Return explicitly labeled sample opportunities for offline/demo workflows."""
    return [dict(item) for item in SAMPLE_OPPORTUNITIES[:limit]]


PROVIDER_REGISTRY = {
    'remotive': fetch_remotive_opportunities,
    'arbeitnow': fetch_arbeitnow_opportunities,
    'sample': fetch_sample_opportunities,
}
