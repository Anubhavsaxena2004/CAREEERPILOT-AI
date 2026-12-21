"""Basic multi-agent orchestrator for CareerPilot AI."""

import hashlib
import json

from .agents import (
    ApplicationAgent,
    DiscoveryAgent,
    OutreachAgent,
    ProfileAgent,
    ResearchAgent,
)


class CareerPilotOrchestrator:
    """Coordinates foundational CareerPilot AI agents across workflow stages."""

    def __init__(self):
        self.profile_agent = ProfileAgent()
        self.discovery_agent = DiscoveryAgent()
        self.research_agent = ResearchAgent()
        self.outreach_agent = OutreachAgent()
        self.application_agent = ApplicationAgent()
        self._stage_cache: dict[str, dict] = {}

    @staticmethod
    def _cache_key(stage: str, payload: dict) -> str:
        serialized = json.dumps(payload, sort_keys=True, default=str)
        digest = hashlib.sha256(serialized.encode('utf-8')).hexdigest()
        return f'{stage}:{digest}'

    def _run_stage(self, stage: str, payload: dict, fn) -> dict:
        key = self._cache_key(stage, payload)
        if key in self._stage_cache:
            cached = dict(self._stage_cache[key])
            cached['cached'] = True
            return cached

        result = fn()
        self._stage_cache[key] = result
        output = dict(result)
        output['cached'] = False
        return output

    def run_workflow(
        self,
        resume_text: str,
        preferred_roles: list[str] | None = None,
        preferred_location: str = '',
        company_info: dict | None = None,
        application_url: str = '',
        candidate_meta: dict | None = None,
    ) -> dict:
        """Execute coordinated agent stages with basic state tracking and error handling."""
        # TODO: Migrate orchestration state machine to LangGraph when full AI pipeline is added.
        workflow_status = 'running'
        stages: dict[str, dict] = {}

        try:
            profile_result = self._run_stage(
                'profile',
                {'resume_text': resume_text},
                lambda: self.profile_agent.run(resume_text),
            )
            stages['profile'] = profile_result

            roles = preferred_roles or []
            discovery_result = self._run_stage(
                'discovery',
                {
                    'roles': roles,
                    'skills': profile_result['skills'],
                    'location': preferred_location,
                },
                lambda: self.discovery_agent.run(
                    preferred_roles=roles,
                    skills=profile_result['skills'],
                    location=preferred_location,
                ),
            )
            stages['discovery'] = discovery_result

            merged_profile = {
                **(candidate_meta or {}),
                'skills': profile_result['skills'],
                'preferred_location': preferred_location,
            }

            if company_info and company_info.get('name'):
                research_result = self._run_stage(
                    'research',
                    company_info,
                    lambda: self.research_agent.run(
                        company_name=company_info['name'],
                        website=company_info.get('website', ''),
                        opportunity_role=company_info.get('role', ''),
                    ),
                )
                stages['research'] = research_result

                outreach_result = self._run_stage(
                    'outreach',
                    {
                        'profile': merged_profile,
                        'company': company_info,
                    },
                    lambda: self.outreach_agent.run(
                        candidate_profile=merged_profile,
                        company_info=company_info,
                        opportunity_role=company_info.get('role', ''),
                    ),
                )
                stages['outreach'] = outreach_result

            if application_url:
                application_result = self._run_stage(
                    'application',
                    {'url': application_url, 'profile': merged_profile},
                    lambda: self.application_agent.run(
                        application_url=application_url,
                        candidate_profile=merged_profile,
                    ),
                )
                stages['application'] = application_result

            workflow_status = 'completed'
            return {
                'workflow_status': workflow_status,
                'stages': stages,
                'error': None,
            }
        except Exception as exc:
            workflow_status = 'failed'
            return {
                'workflow_status': workflow_status,
                'stages': stages,
                'error': str(exc),
            }
