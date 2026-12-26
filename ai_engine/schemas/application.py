from typing import Literal

from pydantic import BaseModel, Field


class ApplicantFacts(BaseModel):
    """What the user has told us. A form is filled from these facts and nothing else."""

    name: str = ""
    email: str = ""
    phone: str = ""
    linkedin_url: str = ""
    github_url: str = ""


class ApplicationInput(BaseModel):
    application_url: str = Field(pattern=r"^https?://")
    applicant: ApplicantFacts = Field(default_factory=ApplicantFacts)


class FormField(BaseModel):
    label: str
    type: Literal["text", "long_text", "choice", "file"]
    required: bool = False
    options: list[str] = Field(default_factory=list)
    value: str = ""
    status: Literal["filled", "attach", "needs_answer"] = "needs_answer"


class ApplicationOutput(BaseModel):
    agent_name: str = "application"
    status: Literal["success", "partial_success"] = "success"
    requires_user_review: Literal[True] = True
    platform: str
    application_url: str
    job_title: str = ""
    # None when the platform cannot tell us whether the job is still listed.
    job_open: bool | None = None
    form_fields: list[FormField] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)
