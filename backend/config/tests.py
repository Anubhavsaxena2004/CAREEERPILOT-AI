from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, connection, transaction
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from agents.models import AgentExecution
from applications.models import Application
from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import MatchResult, Opportunity
from outreach.models import EmailDraft
from resumes.models import Resume
from workflows.models import WorkflowHistory

User = get_user_model()


class HealthCheckTests(APITestCase):
    """Verify core backend API health endpoint."""

    def test_health_check_returns_ok(self):
        url = reverse('api-health-check')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.json(),
            {
                'status': 'ok',
                'service': 'careerpilot-backend',
                'database': 'sqlite',
            },
        )


class DatabaseSchemaTests(TestCase):
    """Verify all 10 CareerPilot AI models, relationships, and constraints."""

    def test_sqlite_tables_created(self):
        tables = set(connection.introspection.table_names())
        expected_tables = {
            'accounts_user',
            'candidates_candidateprofile',
            'resumes_resume',
            'companies_company',
            'opportunities_opportunity',
            'opportunities_matchresult',
            'outreach_emaildraft',
            'applications_application',
            'agents_agentexecution',
            'workflows_workflowhistory',
        }
        self.assertTrue(expected_tables.issubset(tables))

    def test_models_crud_and_constraints(self):
        user = User.objects.create_user(
            email='student@example.com',
            name='Alex Student',
            password='StrongPassword123!',
        )
        self.assertNotEqual(user.password, 'StrongPassword123!')
        self.assertTrue(user.check_password('StrongPassword123!'))
        self.assertIn('student@example.com', str(user))

        profile = CandidateProfile.objects.create(
            user=user,
            skills=['Python', 'Django', 'React'],
            education=[{'school': 'State University', 'degree': 'B.S. CS'}],
            experience=[{'company': 'Lab', 'role': 'Intern'}],
            projects=[{'name': 'CareerPilot'}],
            preferred_roles=['Backend Intern'],
            preferred_location='Remote',
        )
        self.assertEqual(user.candidate_profile, profile)

        resume = Resume.objects.create(
            user=user,
            file=SimpleUploadedFile('resume.pdf', b'%PDF-1.4 mock', content_type='application/pdf'),
            extracted_text='Alex Student Python Django',
        )
        self.assertEqual(user.resumes.count(), 1)
        self.assertIn('student@example.com', str(resume))

        company = Company.objects.create(
            name='Acme AI',
            website='https://acme.example.com',
            description='AI tooling startup',
        )
        self.assertEqual(str(company), 'Acme AI')

        opportunity = Opportunity.objects.create(
            company=company,
            role='Software Engineering Intern',
            description='Build backend APIs',
            location='Remote',
            requirements=['Python', 'Django'],
            application_url='https://acme.example.com/jobs/1',
            source='manual',
        )
        self.assertEqual(company.opportunities.count(), 1)

        match = MatchResult.objects.create(
            profile=profile,
            opportunity=opportunity,
            score=92.5,
            matching_skills=['Python', 'Django'],
            missing_skills=[],
            explanation='Strong backend skills match.',
        )
        self.assertIn('Software Engineering Intern', str(match))

        # Prevent duplicate MatchResult for same profile & opportunity
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                MatchResult.objects.create(profile=profile, opportunity=opportunity, score=50.0)

        draft = EmailDraft.objects.create(
            user=user,
            company=company,
            subject='Interest in SWE Intern role',
            body='Hello Acme AI team...',
        )
        self.assertEqual(draft.status, EmailDraft.Status.PENDING_APPROVAL)

        application = Application.objects.create(
            user=user,
            opportunity=opportunity,
            status=Application.Status.DRAFT,
        )
        self.assertEqual(user.applications.count(), 1)

        # Prevent duplicate Application for same user & opportunity
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Application.objects.create(user=user, opportunity=opportunity)

        agent_exec = AgentExecution.objects.create(
            user=user,
            agent_name='profile_agent',
            input_data={'resume_id': resume.id},
            output_data={'skills': ['Python']},
            status=AgentExecution.Status.COMPLETED,
        )
        self.assertIn('profile_agent', str(agent_exec))

        history = WorkflowHistory.objects.create(
            user=user,
            action='resume_parsed',
            result={'status': 'ok'},
        )
        self.assertIn('resume_parsed', str(history))
