"""Outreach email generation and human-in-the-loop approval services."""

import sys
from pathlib import Path

from agents.models import AgentExecution
from workflows.models import WorkflowHistory

from .models import EmailDraft

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.agents.outreach_agent import OutreachAgent  # noqa: E402


def _format_project_highlight(projects: list) -> str:
    if not projects:
        return ''
    first = projects[0]
    if isinstance(first, dict):
        name = first.get('name') or first.get('title') or 'a recent technical project'
        summary = first.get('summary') or first.get('description') or ''
        return f'{name} ({summary})' if summary else str(name)
    return str(first)


def generate_email_draft(user, profile, company, opportunity=None) -> EmailDraft:
    """Generate a personalized cold email draft and save it for user approval."""
    role_label = opportunity.role if opportunity else 'an engineering internship or junior role'
    candidate_skills = [str(s) for s in (profile.skills or []) if str(s).strip()]

    # Validate base contract via OutreachAgent
    agent = OutreachAgent()
    base_draft = agent.run(
        candidate_profile={'name': user.name, 'skills': candidate_skills},
        company_info={'name': company.name, 'description': company.description},
        opportunity_role=role_label,
    )

    project_highlight = _format_project_highlight(profile.projects or [])
    skills_phrase = ', '.join(candidate_skills[:6]) if candidate_skills else 'software development'

    lines = [
        f'Hi {company.name} Team,',
        '',
        f'My name is {user.name}, and I am excited to reach out regarding {role_label} at {company.name}.',
    ]
    if company.description:
        lines.append(
            f'I have been following your work ({company.description[:180].rstrip(".")}) and would love to contribute.'
        )
    lines.append(f'My core technical skills include {skills_phrase}.')
    if project_highlight:
        lines.append(f'Recently, I built {project_highlight}, which strengthened my hands-on engineering experience.')
    lines.extend(
        [
            '',
            'I would appreciate the chance to connect or share my resume. Thank you for your time!',
            '',
            'Best regards,',
            user.name,
        ]
    )

    subject = base_draft['subject']
    body = '\n'.join(lines)

    draft, _ = EmailDraft.objects.update_or_create(
        user=user,
        company=company,
        subject=subject,
        defaults={
            'body': body,
            'status': EmailDraft.Status.PENDING_APPROVAL,
        },
    )

    AgentExecution.objects.create(
        user=user,
        agent_name='outreach_agent',
        input_data={'company_id': company.id, 'opportunity_id': opportunity.id if opportunity else None},
        output_data={'draft_id': draft.id, 'status': draft.status},
        status=AgentExecution.Status.COMPLETED,
    )
    WorkflowHistory.objects.create(
        user=user,
        action='outreach_draft_generated',
        result={'draft_id': draft.id, 'company': company.name, 'status': draft.status},
    )
    return draft


def review_email_draft(user, draft: EmailDraft, action: str, subject: str | None = None, body: str | None = None) -> EmailDraft:
    """Approve or reject an EmailDraft. Never sends automatically."""
    if subject is not None and subject.strip():
        draft.subject = subject.strip()
    if body is not None and body.strip():
        draft.body = body.strip()

    draft.status = EmailDraft.Status.APPROVED if action == 'approve' else EmailDraft.Status.REJECTED
    draft.save()

    WorkflowHistory.objects.create(
        user=user,
        action=f'outreach_draft_{action}d',
        result={'draft_id': draft.id, 'status': draft.status},
    )
    return draft
