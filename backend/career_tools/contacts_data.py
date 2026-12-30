"""Curated demo contact suggestions for Network Navigator (no external scraping)."""


def get_demo_contacts(
    company: str,
    target_role: str = '',
    contact_type: str = '',
    shared_context: str = '',
) -> list[dict]:
    """Return clearly labeled demo contacts tailored to the user's search inputs."""
    clean_company = company.strip()
    role_hint = target_role.strip() or 'Software Engineering'
    shared = shared_context.strip() or 'Computer Science & Engineering'

    catalog = [
        {
            'name': 'Aarav Mehta (Demo)',
            'job_title': 'University Technical Recruiter',
            'company': clean_company,
            'contact_type': 'Recruiter',
            'email': f"recruiting-demo@{clean_company.lower().replace(' ', '')}.example",
            'profile_url': '',
            'shared_connection': shared,
            'relevance_reason': f'Coordinates early-career hiring for {role_hint} roles at {clean_company}.',
            'is_demo': True,
        },
        {
            'name': 'Priya Nair (Demo)',
            'job_title': f'Senior Software Engineer ({role_hint})',
            'company': clean_company,
            'contact_type': 'Alumni',
            'email': f"alumni-demo@{clean_company.lower().replace(' ', '')}.example",
            'profile_url': '',
            'shared_connection': shared,
            'relevance_reason': f'Alumni working on {role_hint} systems at {clean_company}; strong referral fit.',
            'is_demo': True,
        },
        {
            'name': 'Rohan Kulkarni (Demo)',
            'job_title': f'Engineering Manager — {role_hint}',
            'company': clean_company,
            'contact_type': 'Hiring Manager',
            'email': f"manager-demo@{clean_company.lower().replace(' ', '')}.example",
            'profile_url': '',
            'shared_connection': '',
            'relevance_reason': f'Leads {role_hint} hiring decisions and team project scoping at {clean_company}.',
            'is_demo': True,
        },
        {
            'name': 'Sneha Verma (Demo)',
            'job_title': 'Software Engineer II',
            'company': clean_company,
            'contact_type': 'Employee',
            'email': f"engineer-demo@{clean_company.lower().replace(' ', '')}.example",
            'profile_url': '',
            'shared_connection': shared,
            'relevance_reason': f'Current engineer at {clean_company} who can share team interview insights.',
            'is_demo': True,
        },
    ]

    if contact_type:
        filtered = [c for c in catalog if c['contact_type'] == contact_type]
        return filtered or catalog
    return catalog
