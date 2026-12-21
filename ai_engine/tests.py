"""Unit tests for ai_engine foundational agents and orchestrator."""

import unittest

from ai_engine import CareerPilotOrchestrator
from ai_engine.agents import (
    ApplicationAgent,
    DiscoveryAgent,
    OutreachAgent,
    ProfileAgent,
    ResearchAgent,
)


class AgentsUnitTests(unittest.TestCase):
    def test_profile_agent_validation_and_output(self):
        agent = ProfileAgent()
        with self.assertRaises(ValueError):
            agent.run('   ')

        result = agent.run('Experienced with Python, Django, and React.')
        self.assertEqual(result['status'], 'completed')
        self.assertEqual(result['skills'], ['python', 'django', 'react'])
        self.assertTrue(result['is_placeholder'])

    def test_discovery_agent_validation_and_output(self):
        agent = DiscoveryAgent()
        with self.assertRaises(ValueError):
            agent.run('Backend Intern', ['Python'])  # type: ignore[arg-type]

        result = agent.run(['Backend Intern'], ['python', 'django'], 'Remote')
        self.assertEqual(result['status'], 'completed')
        self.assertEqual(result['total_found'], 0)
        self.assertEqual(result['opportunities'], [])
        self.assertEqual(result['query_params']['location'], 'Remote')

    def test_research_agent_validation_and_output(self):
        agent = ResearchAgent()
        with self.assertRaises(ValueError):
            agent.run('')

        result = agent.run('Acme AI', 'https://acme.example.com', 'SWE Intern')
        self.assertEqual(result['status'], 'completed')
        self.assertEqual(result['company_name'], 'Acme AI')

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


class OrchestratorUnitTests(unittest.TestCase):
    def test_orchestrator_coordinates_and_caches_duplicate_runs(self):
        orchestrator = CareerPilotOrchestrator()
        kwargs = {
            'resume_text': 'Skilled in Python and Django.',
            'preferred_roles': ['Backend Intern'],
            'preferred_location': 'Remote',
            'company_info': {'name': 'Acme AI', 'website': 'https://acme.example.com', 'role': 'SWE Intern'},
            'application_url': 'https://acme.example.com/apply',
            'candidate_meta': {'name': 'Alex', 'email': 'alex@example.com'},
        }

        first = orchestrator.run_workflow(**kwargs)
        self.assertEqual(first['workflow_status'], 'completed')
        self.assertIsNone(first['error'])
        self.assertEqual(set(first['stages'].keys()), {'profile', 'discovery', 'research', 'outreach', 'application'})
        self.assertFalse(first['stages']['profile']['cached'])

        second = orchestrator.run_workflow(**kwargs)
        self.assertEqual(second['workflow_status'], 'completed')
        self.assertTrue(second['stages']['profile']['cached'])

    def test_orchestrator_handles_validation_errors(self):
        orchestrator = CareerPilotOrchestrator()
        result = orchestrator.run_workflow(resume_text='')
        self.assertEqual(result['workflow_status'], 'failed')
        self.assertIsNotNone(result['error'])


if __name__ == '__main__':
    unittest.main()
