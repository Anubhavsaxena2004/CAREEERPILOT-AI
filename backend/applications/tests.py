from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from applications.models import Application
from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import Opportunity
from resumes.models import Resume

User = get_user_model()


class ApplicationAPITests(APITestCase):
    """Test application autofill, duplicate prevention, status updates, and user isolation."""

    def setUp(self):
        self.user_a = User.objects.create_user(
            email='usera@example.com', name='User A', password='StrongPassword123!'
        )
        self.user_b = User.objects.create_user(
            email='userb@example.com', name='User B', password='StrongPassword123!'
        )
        CandidateProfile.objects.create(user=self.user_a, skills=['python', 'django'])
        company = Company.objects.create(name='Acme AI')
        self.opportunity = Opportunity.objects.create(
            company=company,
            role='Backend Intern',
            location='Remote',
            application_url='https://acme.example.com/apply',
        )

    def test_autofill_creates_application_once_and_prevents_duplicates(self):
        self.client.force_authenticate(user=self.user_a)
        autofill_url = reverse('application-autofill')

        res1 = self.client.post(
            autofill_url, {'opportunity_id': self.opportunity.id}, format='json'
        )
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res1.data['created'])
        self.assertEqual(res1.data['autofill']['field_mapping']['email'], 'usera@example.com')

        # Second autofill reuses existing Application without creating duplicate
        res2 = self.client.post(
            autofill_url, {'opportunity_id': self.opportunity.id}, format='json'
        )
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        self.assertFalse(res2.data['created'])
        self.assertEqual(Application.objects.filter(user=self.user_a).count(), 1)

    @patch('ai_engine.agents.application_agent.fetch_job')
    def test_autofill_reads_the_employers_form(self, mock_fetch):
        mock_fetch.return_value = {
            'title': 'Backend Intern',
            'questions': [
                {'label': 'Phone', 'required': True, 'fields': [{'name': 'phone', 'type': 'input_text'}]},
                {'label': 'Why Acme?', 'required': True, 'fields': [{'name': 'question_1', 'type': 'textarea'}]},
            ],
        }
        self.opportunity.application_url = 'https://boards.greenhouse.io/acme/jobs/42'
        self.opportunity.save()
        Resume.objects.create(user=self.user_a, extracted_text='User A\n2021 - 2025\n+91 98765 43210')
        self.client.force_authenticate(user=self.user_a)

        res = self.client.post(
            reverse('application-autofill'), {'opportunity_id': self.opportunity.id}, format='json'
        )

        autofill = res.data['autofill']
        self.assertEqual(autofill['form_fields'][0]['value'], '+91 98765 43210')
        self.assertEqual(autofill['missing_required'], ['Why Acme?'])
        # Reading the form must never count as applying.
        self.assertEqual(res.data['application']['status'], Application.Status.READY_FOR_REVIEW)
        self.assertIsNone(res.data['application']['applied_date'])

    def test_user_isolation_on_applications_and_status_updates(self):
        app_a = Application.objects.create(
            user=self.user_a,
            opportunity=self.opportunity,
            status=Application.Status.READY_FOR_REVIEW,
        )

        # User B cannot see or update User A's application
        self.client.force_authenticate(user=self.user_b)
        list_res = self.client.get(reverse('applications-list'))
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 0)

        patch_res = self.client.patch(
            reverse('applications-update', args=[app_a.id]),
            {'status': Application.Status.SUBMITTED},
            format='json',
        )
        self.assertEqual(patch_res.status_code, status.HTTP_404_NOT_FOUND)

        # User A can update their own application
        self.client.force_authenticate(user=self.user_a)
        ok_patch = self.client.patch(
            reverse('applications-update', args=[app_a.id]),
            {'status': Application.Status.SUBMITTED},
            format='json',
        )
        self.assertEqual(ok_patch.status_code, status.HTTP_200_OK)
        self.assertEqual(ok_patch.data['status'], Application.Status.SUBMITTED)
        self.assertIsNotNone(ok_patch.data['applied_date'])
