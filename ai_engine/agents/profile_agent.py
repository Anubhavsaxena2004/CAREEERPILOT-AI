"""Profile extraction agent (foundational placeholder)."""

BASELINE_SKILLS = (
    'python',
    'django',
    'react',
    'javascript',
    'typescript',
    'sql',
    'git',
    'docker',
)


class ProfileAgent:
    """Extracts a basic structured candidate profile from resume text."""

    def run(self, resume_text: str) -> dict:
        if not isinstance(resume_text, str) or not resume_text.strip():
            raise ValueError('resume_text must be a non-empty string.')

        normalized = resume_text.lower()
        detected_skills = [
            skill for skill in BASELINE_SKILLS if skill in normalized
        ]

        # TODO: Replace keyword matching with configurable LLM structured extraction
        # using prompts from ai_engine/prompts/ to parse education, experience, and projects.
        return {
            'status': 'completed',
            'skills': detected_skills,
            'education': [],
            'experience': [],
            'projects': [],
            'summary': f'Extracted {len(detected_skills)} baseline skill(s) from resume text.',
            'is_placeholder': True,
        }
