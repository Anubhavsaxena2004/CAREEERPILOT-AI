"""Exchange candidate details between CandidateProfile and the agents."""

import sys
from pathlib import Path

from agents.models import AgentExecution

from .models import CandidateProfile

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.agents.profile_agent import ProfileAgent  # noqa: E402

LIST_FIELDS = ('skills', 'preferred_roles')
RECORD_FIELDS = ('education', 'experience', 'projects')


def candidate_for_agents(user, profile) -> dict:
    """Describe the user in the form the research, outreach and application agents expect."""
    return {
        'name': user.name,
        'email': user.email,
        'skills': profile.skills,
        'education': profile.education,
        'experience': profile.experience,
        'projects': profile.projects,
        'preferred_location': profile.preferred_location,
    }


def fill_profile_from_resume(user, resume_text: str) -> list[str]:
    """Fill the profile fields the user has left empty. Return the names of those filled."""
    profile, _ = CandidateProfile.objects.get_or_create(user=user)
    empty = [name for name in LIST_FIELDS + RECORD_FIELDS if not getattr(profile, name)]
    if not empty:
        return []

    result = ProfileAgent().run(resume_text)
    if result['extraction_method'] == 'heuristic':
        # Without an LLM the parser returns one item per resume line, which would split
        # a single job into several cards. The user adds those sections by hand instead.
        empty = [name for name in empty if name not in RECORD_FIELDS]

    filled = [name for name in empty if result[name]]
    for name in filled:
        setattr(profile, name, result[name])
    if filled:
        profile.save(update_fields=[*filled, 'updated_at'])

    AgentExecution.objects.create(
        user=user,
        agent_name='profile_agent',
        input_data={'resume_characters': len(resume_text)},
        output_data={
            'filled_fields': filled,
            'extraction_method': result['extraction_method'],
            'warnings': result['warnings'],
        },
        status=result['status'],
    )
    return filled
