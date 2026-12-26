from typing import Literal

from pydantic import BaseModel, Field

from ai_engine.schemas.discovery import CandidateProfile
from ai_engine.schemas.research import SourceError


class OutreachInput(BaseModel):
    candidate_profile: CandidateProfile
    company_name: str = Field(min_length=1)
    company_website: str = ""
    company_summary: str = ""
    job_title: str = ""
    # What the role or company asks for. Decides which skills and project to mention.
    target_skills: list[str] = Field(default_factory=list)


class EmailFacts(BaseModel):
    """The only facts an email may use, whether Gemini or the template writes it."""

    candidate_name: str
    company: str
    role: str
    company_summary: str = ""
    skills: list[str] = Field(default_factory=list)
    project: str = ""
    experience: list[str] = Field(default_factory=list)
    education: str = ""


class OutreachContact(BaseModel):
    email: str
    name: str = ""
    position: str = ""
    confidence: int = 0


class OutreachMeta(BaseModel):
    generation_method: Literal["gemini", "template"] = "template"
    errors: list[SourceError] = Field(default_factory=list)


class OutreachOutput(BaseModel):
    agent_name: str = "outreach"
    status: Literal["success", "partial_success"] = "success"
    requires_approval: Literal[True] = True
    subject: str
    body: str
    highlighted_skills: list[str] = Field(default_factory=list)
    highlighted_project: str = ""
    contacts: list[OutreachContact] = Field(default_factory=list)
    meta: OutreachMeta
