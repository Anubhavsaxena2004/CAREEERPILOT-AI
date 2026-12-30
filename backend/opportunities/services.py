"""Business services for Opportunity Discovery and Evidence-Based Matching."""

import sys
from pathlib import Path

from agents.models import AgentExecution
from companies.models import Company
from workflows.models import WorkflowHistory

from .models import MatchResult, Opportunity
from .providers import PROVIDER_REGISTRY, extract_keywords_from_text

# Ensure project root is importable for ai_engine
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.agents.discovery_agent import DiscoveryAgent  # noqa: E402

LIVE_SOURCES = [*DiscoveryAgent.SOURCE_NAMES, 'arbeitnow']


def _matches_location(item: dict, location: str) -> bool:
    item_location = (item.get('location') or 'Remote').lower()
    return not location or location.lower() in item_location or 'remote' in item_location


def discover_and_store_opportunities(
    user,
    preferred_roles: list[str],
    skills: list[str],
    location: str = '',
    sources: list[str] | None = None,
    limit: int = 10,
) -> dict:
    """Query configured providers, deduplicate, and store valid opportunities in SQLite."""
    agent = DiscoveryAgent()
    query_params = agent.plan(preferred_roles, skills, location)
    selected_sources = sources or LIVE_SOURCES

    if selected_sources == ['sample']:
        existing_samples = list(
            Opportunity.objects.select_related('company')
            .filter(source__in=['sample', 'demo'])[:limit]
        )
        if existing_samples:
            return {
                'opportunities': existing_samples,
                'provider_errors': {},
                'query_params': query_params,
            }

    raw_items: list[dict] = []
    provider_errors: dict[str, str] = {}

    agent_sources = [name for name in selected_sources if name in agent.SOURCE_NAMES]
    if agent_sources:
        # The agent has already applied the location, and its providers word it differently
        # (Jooble says "work from home"), so its results skip _matches_location.
        agent_result = agent.run(
            preferred_roles=preferred_roles,
            skills=skills,
            location=location,
            sources=agent_sources,
            max_results=limit,
        )
        raw_items.extend(agent_result['opportunities'])
        provider_errors.update(agent_result['provider_errors'])

    for source_name in selected_sources:
        if source_name in agent_sources:
            continue
        fetcher = PROVIDER_REGISTRY.get(source_name)
        if not fetcher:
            provider_errors[source_name] = f'Unsupported provider: {source_name}'
            continue
        try:
            fetched = fetcher(query_params['roles'], query_params['skills'], limit=limit)
            raw_items.extend(item for item in fetched if _matches_location(item, location))
        except Exception as exc:
            provider_errors[source_name] = str(exc)

    seen_keys: set[tuple[str, str, str]] = set()
    saved_opportunities: list[Opportunity] = []

    for item in raw_items:
        company_name = (item.get('company_name') or '').strip()
        role = (item.get('role') or '').strip()
        item_location = (item.get('location') or 'Remote').strip()
        if not company_name or not role:
            continue

        dedup_key = (company_name.lower(), role.lower(), item_location.lower())
        if dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)

        company, _ = Company.objects.get_or_create(
            name=company_name,
            defaults={'website': item.get('company_website', '')},
        )
        if item.get('company_website') and not company.website:
            company.website = item['company_website']
            company.save(update_fields=['website', 'updated_at'])

        opportunity, _ = Opportunity.objects.get_or_create(
            company=company,
            role=role,
            location=item_location,
            defaults={
                'description': item.get('description', ''),
                'requirements': item.get('requirements', []),
                'application_url': item.get('application_url', ''),
                'source': item.get('source', ''),
            },
        )
        saved_opportunities.append(opportunity)

    AgentExecution.objects.create(
        user=user,
        agent_name='discovery_agent',
        input_data={
            'preferred_roles': preferred_roles,
            'skills': skills,
            'location': location,
            'sources': selected_sources,
        },
        output_data={
            'stored_count': len(saved_opportunities),
            'provider_errors': provider_errors,
        },
        status=AgentExecution.Status.COMPLETED,
    )
    WorkflowHistory.objects.create(
        user=user,
        action='opportunities_searched',
        result={
            'stored_count': len(saved_opportunities),
            'sources': selected_sources,
        },
    )

    return {
        'opportunities': saved_opportunities,
        'provider_errors': provider_errors,
        'query_params': query_params,
    }


SKILL_ALIASES = {
    'react.js': 'react',
    'reactjs': 'react',
    'node': 'node.js',
    'nodejs': 'node.js',
    'next': 'next.js',
    'nextjs': 'next.js',
    'express': 'express.js',
    'expressjs': 'express.js',
    'tailwind css': 'tailwind',
    'tailwindcss': 'tailwind',
    'rest api': 'rest',
    'rest apis': 'rest',
    'restful api': 'rest',
    'restful apis': 'rest',
    'javascript (es6+)': 'javascript',
    'js': 'javascript',
    'ts': 'typescript',
    'html5': 'html',
    'css3': 'css',
    'postgres': 'postgresql',
    'golang': 'go',
    'k8s': 'kubernetes',
    'ml': 'machine learning',
    'drf': 'django rest framework',
    'oauth 2.0': 'oauth',
    'oauth2': 'oauth',
    'jwt authentication': 'jwt',
    'llm api integration': 'llm',
    'dsa': 'data structures and algorithms',
    'data structures & algorithms': 'data structures and algorithms',
}

NON_SKILL_NOISE = {
    'remote', 'hybrid', 'onsite', 'on-site', 'full-time', 'full time',
    'part-time', 'part time', 'internship', 'intern', 'contract', 'freelance',
    'entry level', 'junior', 'senior',
}


def normalize_skill(skill: str) -> str:
    """Normalize casing, whitespace, and common technology aliases."""
    cleaned = ' '.join(str(skill).strip().lower().split())
    return SKILL_ALIASES.get(cleaned, cleaned)


def _expand_skill_tokens(raw_skill: str) -> set[str]:
    """Expand a candidate skill string into normalized canonical tokens."""
    import re

    cleaned = ' '.join(str(raw_skill).strip().lower().split())
    if not cleaned:
        return set()
    tokens = {normalize_skill(cleaned)}
    # Strip parenthetical notes like "JavaScript (ES6+)" -> "javascript"
    without_parens = re.sub(r'\s*\([^)]*\)', '', cleaned).strip()
    if without_parens:
        tokens.add(normalize_skill(without_parens))
    # Split compound entries like "Git and GitHub" or "Data Structures & Algorithms"
    for part in re.split(r'\s*(?:,|/|&|\band\b)\s*', without_parens or cleaned):
        part = part.strip()
        if part:
            tokens.add(normalize_skill(part))
    for kw in extract_keywords_from_text(cleaned):
        tokens.add(normalize_skill(kw))
    return {t for t in tokens if t and t not in NON_SKILL_NOISE}


def _collect_candidate_skills(profile) -> set[str]:
    skills: set[str] = set()
    for raw in profile.skills or []:
        skills.update(_expand_skill_tokens(str(raw)))
    for item in (profile.projects or []) + (profile.experience or []):
        text = str(item)
        for kw in extract_keywords_from_text(text):
            skills.add(normalize_skill(kw))
    return skills


def calculate_opportunity_match(profile, opportunity: Opportunity) -> MatchResult:
    """Compute an evidence-based match score between CandidateProfile and Opportunity."""
    candidate_skills = _collect_candidate_skills(profile)
    raw_reqs = [
        normalize_skill(r)
        for r in (opportunity.requirements or [])
        if str(r).strip() and normalize_skill(r) not in NON_SKILL_NOISE
    ]
    desc_reqs = [
        normalize_skill(k)
        for k in extract_keywords_from_text(opportunity.description)
    ]
    target_skills = sorted({r for r in (raw_reqs + desc_reqs) if r and r not in NON_SKILL_NOISE})

    if not target_skills:
        matching_skills: list[str] = []
        missing_skills: list[str] = []
        score = 0.0
        explanation = (
            'No explicit technical skill requirements were found on this opportunity; '
            'review the job description directly.'
        )
    else:
        matching_skills = [s for s in target_skills if s in candidate_skills]
        missing_skills = [s for s in target_skills if s not in candidate_skills]
        score = round((len(matching_skills) / len(target_skills)) * 100.0, 2)
        explanation = (
            f'Matched {len(matching_skills)} of {len(target_skills)} required skills '
            f'({score:.1f}%).'
        )
        if missing_skills:
            explanation += f" Missing: {', '.join(missing_skills[:5])}."

    match_result, _ = MatchResult.objects.update_or_create(
        profile=profile,
        opportunity=opportunity,
        defaults={
            'score': score,
            'matching_skills': matching_skills,
            'missing_skills': missing_skills,
            'explanation': explanation,
        },
    )
    return match_result
