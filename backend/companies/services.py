"""Company research service using BeautifulSoup on supported public web pages."""

import sys
from pathlib import Path

import requests
from bs4 import BeautifulSoup

from agents.models import AgentExecution
from opportunities.providers import extract_keywords_from_text
from workflows.models import WorkflowHistory

from .models import Company

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.agents.research_agent import ResearchAgent  # noqa: E402


def _extract_public_website_info(website: str) -> dict:
    """Fetch and parse publicly accessible company page metadata with BeautifulSoup."""
    if not website or not (website.startswith('http://') or website.startswith('https://')):
        return {
            'fetched': False,
            'title': '',
            'meta_description': '',
            'headings': [],
            'technologies': [],
            'error': 'No valid http/https website URL provided.',
        }

    try:
        response = requests.get(
            website,
            timeout=8,
            headers={'User-Agent': 'CareerPilotAI-ResearchBot/1.0'},
        )
        response.raise_for_status()
    except Exception as exc:
        return {
            'fetched': False,
            'title': '',
            'meta_description': '',
            'headings': [],
            'technologies': [],
            'error': f'Unable to fetch public page: {exc}',
        }

    soup = BeautifulSoup(response.text, 'html.parser')
    title = soup.title.string.strip() if soup.title and soup.title.string else ''

    meta_tag = soup.find('meta', attrs={'name': 'description'}) or soup.find(
        'meta', attrs={'property': 'og:description'}
    )
    meta_desc = ''
    if meta_tag and meta_tag.get('content'):
        meta_desc = str(meta_tag['content']).strip()

    headings = [
        h.get_text(' ', strip=True)
        for h in soup.find_all(['h1', 'h2'])[:6]
        if h.get_text(' ', strip=True)
    ]
    body_text = soup.get_text(' ', strip=True)[:5000]
    technologies = extract_keywords_from_text(f'{title} {meta_desc} {body_text}')

    return {
        'fetched': True,
        'title': title,
        'meta_description': meta_desc,
        'headings': headings,
        'technologies': technologies,
        'error': None,
    }


def research_company(
    user,
    company_name: str,
    website: str = '',
    opportunity=None,
    profile=None,
) -> dict:
    """Research a company, compare skills if an opportunity is given, and persist summary."""
    agent = ResearchAgent()
    base_result = agent.run(
        company_name=company_name,
        website=website,
        opportunity_role=opportunity.role if opportunity else '',
    )

    company, _ = Company.objects.get_or_create(name=base_result['company_name'])
    effective_website = (website or company.website or '').strip()
    if effective_website and effective_website != company.website:
        company.website = effective_website

    web_info = _extract_public_website_info(effective_website)

    summary_parts = []
    if web_info['title']:
        summary_parts.append(web_info['title'])
    if web_info['meta_description']:
        summary_parts.append(web_info['meta_description'])
    elif web_info['headings']:
        summary_parts.append('Focus areas: ' + '; '.join(web_info['headings'][:3]))

    if summary_parts:
        summary_text = ' — '.join(summary_parts)
    elif company.description:
        summary_text = company.description
    else:
        summary_text = base_result['summary']

    if web_info['technologies']:
        summary_text += f" | Detected technologies: {', '.join(web_info['technologies'])}."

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
            'fetched': web_info['fetched'],
            'technologies': web_info['technologies'],
            'error': web_info['error'],
        },
        status=AgentExecution.Status.COMPLETED,
    )
    WorkflowHistory.objects.create(
        user=user,
        action='company_researched',
        result={'company_id': company.id, 'company_name': company.name},
    )

    return {
        'company': company,
        'research_summary': summary_text,
        'website_fetched': web_info['fetched'],
        'extracted_technologies': web_info['technologies'],
        'headings': web_info['headings'],
        'fetch_note': web_info['error'],
        'skill_comparison': skill_comparison,
    }
