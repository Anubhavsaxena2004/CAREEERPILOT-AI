"""Outreach email drafting agent (foundational placeholder)."""


class OutreachAgent:
    """Drafts a cold outreach email that requires explicit human approval."""

    def run(
        self,
        candidate_profile: dict,
        company_info: dict,
        opportunity_role: str = '',
    ) -> dict:
        if not isinstance(candidate_profile, dict):
            raise ValueError('candidate_profile must be a dictionary.')
        if not isinstance(company_info, dict):
            raise ValueError('company_info must be a dictionary.')

        company_name = str(company_info.get('name', '')).strip()
        if not company_name:
            raise ValueError('company_info must include a non-empty "name".')

        candidate_name = str(candidate_profile.get('name', 'Candidate')).strip() or 'Candidate'
        skills = candidate_profile.get('skills') or []
        skills_text = ', '.join(str(s) for s in skills[:5]) if skills else 'software engineering'
        role_label = opportunity_role.strip() or 'an internship or entry-level role'

        # TODO: Replace template with personalized LLM outreach generation
        # using ai_engine/prompts/ and company research context.
        subject = f'Interest in {role_label} at {company_name}'
        body = (
            f'Hi {company_name} Team,\n\n'
            f'My name is {candidate_name}, and I am reaching out regarding {role_label}. '
            f'My background includes {skills_text}.\n\n'
            f'I would welcome the opportunity to connect.\n\n'
            f'Best regards,\n{candidate_name}'
        )

        return {
            'status': 'pending_approval',
            'requires_approval': True,
            'company_name': company_name,
            'subject': subject,
            'body': body,
            'is_placeholder': True,
        }
