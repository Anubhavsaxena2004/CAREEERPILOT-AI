"""Opportunity discovery agent (foundational placeholder)."""


class DiscoveryAgent:
    """Prepares opportunity search queries from candidate preferences."""

    def run(
        self,
        preferred_roles: list[str],
        skills: list[str],
        location: str = '',
    ) -> dict:
        if not isinstance(preferred_roles, list):
            raise ValueError('preferred_roles must be a list of strings.')
        if not isinstance(skills, list):
            raise ValueError('skills must be a list of strings.')
        if not isinstance(location, str):
            raise ValueError('location must be a string.')

        clean_roles = [str(role).strip() for role in preferred_roles if str(role).strip()]
        clean_skills = [str(skill).strip() for skill in skills if str(skill).strip()]

        # TODO: Integrate live opportunity discovery sources / supported job APIs
        # and semantic matching against CandidateProfile.
        return {
            'status': 'completed',
            'query_params': {
                'roles': clean_roles,
                'skills': clean_skills,
                'location': location.strip(),
            },
            'opportunities': [],
            'total_found': 0,
            'is_placeholder': True,
        }
