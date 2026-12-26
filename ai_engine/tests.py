"""Unit tests for the agent interfaces used by the backend, and the orchestrator."""

import unittest
from unittest.mock import AsyncMock, patch

from ai_engine import CareerPilotOrchestrator
from ai_engine.agents import (
    ApplicationAgent,
    DiscoveryAgent,
    OutreachAgent,
    ProfileAgent,
    ResearchAgent,
)
from ai_engine.schemas.discovery import NormalizedOpportunity
from ai_engine.services.discovery.cache import DiscoveryCache
from ai_engine.services.discovery.sources.base import BaseJobSource
from ai_engine.services.research.cache import ResearchCache
from ai_engine.services.research.scraper import parse_html_page
from ai_engine.testing import without_provider_keys

ACME_HTML = (
    '<html><head><title>Acme AI</title>'
    '<meta name="description" content="Developer tools built with Python and React.">'
    '</head><body><h1>Developer Automation</h1></body></html>'
)


class StubJobSource(BaseJobSource):
    name = 'greenhouse'

    def is_configured(self):
        return True

    async def search(self, client, query, location, limit=20):
        return [
            NormalizedOpportunity(
                source='greenhouse',
                external_id='gh_1',
                company_name='Acme AI',
                role_title='Backend Intern',
                location='Remote',
                description='Build Python and Django APIs.',
                apply_url='https://boards.greenhouse.io/acme/jobs/1',
            )
        ]


class OfflineTestCase(unittest.TestCase):
    """Runs the real agents with no provider keys and a stubbed company website."""

    def setUp(self):
        DiscoveryCache.clear_memory()
        ResearchCache.clear_memory()
        page, _ = parse_html_page(ACME_HTML, 'https://acme.example.com/')
        website = patch(
            'ai_engine.agents.research_agent.fetch_company_pages',
            AsyncMock(return_value=[page]),
        )
        for context in (without_provider_keys(), website):
            context.start()
            self.addCleanup(context.stop)


class AgentsUnitTests(OfflineTestCase):
    def test_profile_agent_validation_and_output(self):
        agent = ProfileAgent()
        with self.assertRaises(ValueError):
            agent.run('   ')

        result = agent.run('Experienced with Python, Django, and React.')
        self.assertEqual(result['status'], 'completed')
        self.assertEqual(result['skills'], ['Django', 'Python', 'React'])

    def test_discovery_agent_validation_and_output(self):
        agent = DiscoveryAgent(sources=[StubJobSource()])
        with self.assertRaises(ValueError):
            agent.run('Backend Intern', ['Python'])  # type: ignore[arg-type]

        result = agent.run(['Backend Intern'], ['python', 'django'], 'Remote')
        self.assertEqual(result['status'], 'completed')
        self.assertEqual(result['total_found'], 1)
        self.assertEqual(result['opportunities'][0]['role'], 'Backend Intern')
        self.assertEqual(result['opportunities'][0]['requirements'], ['django', 'python'])
        self.assertEqual(result['query_params']['location'], 'Remote')

    def test_research_agent_validation_and_output(self):
        agent = ResearchAgent()
        with self.assertRaises(ValueError):
            agent.run('')

        result = agent.run('Acme AI', 'https://acme.example.com', 'SWE Intern')
        self.assertEqual(result['status'], 'completed')
        self.assertEqual(result['company_name'], 'Acme AI')
        self.assertEqual(result['technologies'], ['Python', 'React'])

    def test_outreach_agent_requires_approval(self):
        agent = OutreachAgent()
        with self.assertRaises(ValueError):
            agent.run({}, {})

        result = agent.run(
            candidate_profile={'name': 'Alex', 'skills': ['python', 'django']},
            company_info={'name': 'Acme AI'},
            opportunity_role='SWE Intern',
        )
        self.assertEqual(result['status'], 'pending_approval')
        self.assertTrue(result['requires_approval'])
        self.assertIn('Acme AI', result['subject'])

    def test_application_agent_validation_and_mapping(self):
        agent = ApplicationAgent()
        with self.assertRaises(ValueError):
            agent.run('not-a-url', {})

        result = agent.run(
            'https://acme.example.com/apply',
            {'name': 'Alex', 'email': 'alex@example.com', 'skills': ['python']},
        )
        self.assertEqual(result['status'], 'ready_for_review')
        self.assertTrue(result['requires_user_review'])
        self.assertEqual(result['field_mapping']['email'], 'alex@example.com')


class OrchestratorUnitTests(OfflineTestCase):
    def setUp(self):
        super().setUp()
        self.orchestrator = CareerPilotOrchestrator()
        self.orchestrator.discovery_agent = DiscoveryAgent(sources=[StubJobSource()])

    def test_orchestrator_coordinates_and_caches_duplicate_runs(self):
        kwargs = {
            'resume_text': 'Skilled in Python and Django.',
            'preferred_roles': ['Backend Intern'],
            'preferred_location': 'Remote',
            'company_info': {'name': 'Acme AI', 'website': 'https://acme.example.com', 'role': 'SWE Intern'},
            'application_url': 'https://acme.example.com/apply',
            'candidate_meta': {'name': 'Alex', 'email': 'alex@example.com'},
        }

        first = self.orchestrator.run_workflow(**kwargs)
        self.assertIsNone(first['error'])
        self.assertEqual(first['workflow_status'], 'completed')
        self.assertEqual(set(first['stages'].keys()), {'profile', 'discovery', 'research', 'outreach', 'application'})
        self.assertFalse(first['stages']['profile']['cached'])

        second = self.orchestrator.run_workflow(**kwargs)
        self.assertEqual(second['workflow_status'], 'completed')
        self.assertTrue(second['stages']['profile']['cached'])

    def test_orchestrator_passes_research_to_outreach(self):
        result = self.orchestrator.run_workflow(
            resume_text='Skilled in Java, Python and React.',
            company_info={'name': 'Acme AI', 'website': 'https://acme.example.com'},
            candidate_meta={'name': 'Alex'},
        )
        outreach = result['stages']['outreach']
        self.assertIn('Developer tools built with Python and React', outreach['body'])
        self.assertEqual(outreach['highlighted_skills'], ['Python', 'React', 'Java'])

    def test_orchestrator_retries_a_failed_stage(self):
        failed = {'status': 'failed', 'opportunities': []}
        found = {'status': 'completed', 'opportunities': ['job']}
        with patch.object(self.orchestrator.discovery_agent, 'run', side_effect=[failed, found]):
            first = self.orchestrator.run_workflow(resume_text='Skilled in Python.')
            second = self.orchestrator.run_workflow(resume_text='Skilled in Python.')

        self.assertEqual(first['stages']['discovery']['status'], 'failed')
        self.assertEqual(second['stages']['discovery']['opportunities'], ['job'])
        self.assertTrue(second['stages']['profile']['cached'])

    def test_orchestrator_handles_validation_errors(self):
        result = self.orchestrator.run_workflow(resume_text='')
        self.assertEqual(result['workflow_status'], 'failed')
        self.assertIsNotNone(result['error'])


if __name__ == '__main__':
    unittest.main()
