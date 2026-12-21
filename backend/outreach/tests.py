from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import Opportunity
from outreach.models import EmailDraft

User = get_user_model()


class OutreachAPITests(APITestCase):
    """Test personalized email draft generation and explicit user approval."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='outreach.user@example.com',
            name='Alex Student',
            password='StrongPassword123!',
        )
        CandidateProfile.objects.create(
            user=self.user,
            skills=['Python', 'Django', 'React'],
            projects=[{'name': 'CareerPilot AI', 'summary': 'Autonomous career platform'}],
        )
        self.company = Company.objects.create(
            name='Acme AI',
            description='Builds AI developer tools with Python and Django.',
        )
        self.opportunity = Opportunity.objects.create(
            company=self.company,
            role='Backend Intern',
            location='Remote',
        )
        self.client.force_authenticate(user=self.user)

    def test_generate_creates_pending_draft_and_never_auto_sends(self):
        gen_url = reverse('outreach-generate')
        res = self.client.post(
            gen_url,
            {'company_id': self.company.id, 'opportunity_id': self.opportunity.id},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['status'], EmailDraft.Status.PENDING_APPROVAL)
        self.assertIn('CareerPilot AI', res.data['body'])
        self.assertIn('Python', res.data['body'])

        # Explicit user approval with optional edit
        approve_url = reverse('outreach-approve')
        app_res = self.client.post(
            approve_url,
            {
                'draft_id': res.data['id'],
                'action': 'approve',
                'subject': 'Edited Subject: Backend Intern at Acme AI',
            },
            format='json',
        )
        self.assertEqual(app_res.status_code, status.HTTP_200_OK)
        self.assertEqual(app_res.data['status'], EmailDraft.Status.APPROVED)
        self.assertEqual(app_res.data['subject'], 'Edited Subject: Backend Intern at Acme AI')
