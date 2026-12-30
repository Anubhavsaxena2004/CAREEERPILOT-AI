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

LIVE_SOURCES = [*DiscoveryAgent.SOURCE_NAMES, 'remotive', 'arbeitnow']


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


def _collect_candidate_skills(profile) -> set[str]:
    skills = {str(s).strip().lower() for s in (profile.skills or []) if str(s).strip()}
    for project in profile.projects or []:
        text = str(project)
        skills.update(extract_keywords_from_text(text))
    return skills


def calculate_opportunity_match(profile, opportunity: Opportunity) -> MatchResult:
    """Compute an evidence-based match score between CandidateProfile and Opportunity."""
    candidate_skills = _collect_candidate_skills(profile)
    raw_reqs = [str(r).strip().lower() for r in (opportunity.requirements or []) if str(r).strip()]
    if not raw_reqs:
        raw_reqs = extract_keywords_from_text(opportunity.description)
    target_skills = sorted(set(raw_reqs))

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
