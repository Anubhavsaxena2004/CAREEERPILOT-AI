"""Specialized AI agent placeholders for CareerPilot AI."""

from .application_agent import ApplicationAgent
from .discovery_agent import DiscoveryAgent
from .outreach_agent import OutreachAgent
from .profile_agent import ProfileAgent
from .research_agent import ResearchAgent

__all__ = [
    'ProfileAgent',
    'DiscoveryAgent',
    'ResearchAgent',
    'OutreachAgent',
    'ApplicationAgent',
]
