"""Outreach email generation and human-in-the-loop approval services."""

import sys
from pathlib import Path

from agents.models import AgentExecution
from candidates.services import candidate_for_agents
from workflows.models import WorkflowHistory

from .models import EmailDraft

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.agents.outreach_agent import OutreachAgent  # noqa: E402


def generate_email_draft(user, profile, company, opportunity=None) -> EmailDraft:
    """Generate a personalized cold email draft and save it for user approval."""
    result = OutreachAgent().run(
        candidate_profile=candidate_for_agents(user, profile),
        company_info={
            'name': company.name,
            'website': company.website,
            'description': company.description,
            'required_skills': opportunity.requirements if opportunity else [],
        },
        opportunity_role=opportunity.role if opportunity else 'an engineering internship or junior role',
    )

    draft, _ = EmailDraft.objects.update_or_create(
        user=user,
        company=company,
        subject=result['subject'],
        defaults={
            'body': result['body'],
            'contacts': result['contacts'],
            'status': EmailDraft.Status.PENDING_APPROVAL,
        },
    )

    AgentExecution.objects.create(
        user=user,
        agent_name='outreach_agent',
        input_data={'company_id': company.id, 'opportunity_id': opportunity.id if opportunity else None},
        output_data={
            'draft_id': draft.id,
            'status': draft.status,
            'generation_method': result['generation_method'],
            'errors': result['errors'],
        },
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
