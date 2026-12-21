"""Company research agent (foundational placeholder)."""


class ResearchAgent:
    """Generates a basic company and role research summary structure."""

    def run(
        self,
        company_name: str,
        website: str = '',
        opportunity_role: str = '',
    ) -> dict:
        if not isinstance(company_name, str) or not company_name.strip():
            raise ValueError('company_name must be a non-empty string.')
        if not isinstance(website, str):
            raise ValueError('website must be a string.')
        if not isinstance(opportunity_role, str):
            raise ValueError('opportunity_role must be a string.')

        clean_name = company_name.strip()

        # TODO: Add BeautifulSoup website extraction for supported company pages
        # and LLM-based synthesis via the configurable AI service layer.
        return {
            'status': 'completed',
            'company_name': clean_name,
            'website': website.strip(),
            'opportunity_role': opportunity_role.strip(),
            'summary': f'Placeholder research summary for {clean_name}.',
            'key_focus_areas': [],
            'is_placeholder': True,
        }
