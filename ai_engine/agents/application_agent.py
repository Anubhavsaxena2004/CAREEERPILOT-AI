"""Application form mapping agent (foundational placeholder)."""


class ApplicationAgent:
    """Prepares basic form field mappings for user-reviewed application autofill."""

    def run(self, application_url: str, candidate_profile: dict) -> dict:
        if not isinstance(application_url, str) or not application_url.strip():
            raise ValueError('application_url must be a non-empty string.')
        clean_url = application_url.strip()
        if not (clean_url.startswith('http://') or clean_url.startswith('https://')):
            raise ValueError('application_url must start with http:// or https://.')
        if not isinstance(candidate_profile, dict):
            raise ValueError('candidate_profile must be a dictionary.')

        # TODO: Integrate Playwright form inspection and autofill for supported sites,
        # handing control back to the user on CAPTCHA or authentication walls.
        field_mapping = {
            'full_name': str(candidate_profile.get('name', '')).strip(),
            'email': str(candidate_profile.get('email', '')).strip(),
            'skills': candidate_profile.get('skills', []),
            'preferred_location': str(candidate_profile.get('preferred_location', '')).strip(),
        }

        return {
            'status': 'ready_for_review',
            'application_url': clean_url,
            'field_mapping': field_mapping,
            'requires_user_review': True,
            'automation_status': 'mapped_only',
            'is_placeholder': True,
        }
