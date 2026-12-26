"""Company research service: runs the research agent and stores what it finds."""

import sys
from pathlib import Path

from agents.models import AgentExecution
from workflows.models import WorkflowHistory

from .models import Company

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.agents.research_agent import ResearchAgent  # noqa: E402


def research_company(
    user,
    company_name: str,
    website: str = '',
    opportunity=None,
    profile=None,
) -> dict:
    """Research a company, compare skills if an opportunity is given, and persist summary."""
    company, _ = Company.objects.get_or_create(name=company_name.strip())
    effective_website = (website or company.website or '').strip()
    if effective_website and effective_website != company.website:
        company.website = effective_website

    result = ResearchAgent().run(
        company_name=company.name,
        website=effective_website,
        opportunity_role=opportunity.role if opportunity else '',
        candidate_profile={
            'name': user.name,
            'skills': profile.skills,
            'education': profile.education,
            'experience': profile.experience,
            'projects': profile.projects,
        } if profile else None,
        job_description=opportunity.description if opportunity else '',
        required_skills=opportunity.requirements if opportunity else None,
    )
    technologies = [name.lower() for name in result['technologies']]

    if result['sources_used']:
        summary_text = result['summary']
        if technologies:
            summary_text += f" | Detected technologies: {', '.join(technologies)}."
    else:
        # Nothing new was found, so keep an earlier summary if there is one.
        summary_text = company.description or result['summary']

    fetch_note = ' '.join(result['errors']) or None
    if not effective_website and not result['sources_used']:
        fetch_note = 'No valid http/https website URL provided.'

    company.description = summary_text
    company.save()

    skill_comparison = {'matching_skills': [], 'missing_skills': []}
    if profile and opportunity:
        candidate_skills = {str(s).strip().lower() for s in (profile.skills or []) if str(s).strip()}
        req_skills = [str(r).strip().lower() for r in (opportunity.requirements or []) if str(r).strip()]
        skill_comparison = {
            'matching_skills': [s for s in req_skills if s in candidate_skills],
            'missing_skills': [s for s in req_skills if s not in candidate_skills],
        }

    AgentExecution.objects.create(
        user=user,
        agent_name='research_agent',
        input_data={'company_name': company.name, 'website': effective_website},
        output_data={
            'fetched': result['website_fetched'],
            'technologies': technologies,
            'error': fetch_note,
        },
        status=result['status'],
    )
    WorkflowHistory.objects.create(
        user=user,
        action='company_researched',
        result={'company_id': company.id, 'company_name': company.name},
    )

    return {
        'company': company,
        'research_summary': summary_text,
        'website_fetched': result['website_fetched'],
        'extracted_technologies': technologies,
        'headings': result['key_focus_areas'],
        'fetch_note': fetch_note,
        'skill_comparison': skill_comparison,
        'research': result['research'],
    }
