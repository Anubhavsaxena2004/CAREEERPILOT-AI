from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from applications.models import Application
from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import MatchResult, Opportunity
from outreach.models import EmailDraft

User = get_user_model()


class AuthenticationAPITests(APITestCase):
    """Test registration, login, duplicate email prevention, and protected routes."""

    def test_register_creates_user_profile_and_returns_jwt(self):
        url = reverse('auth-register')
        payload = {
            'name': 'Alex Student',
            'email': 'Alex@Example.com',
            'password': 'StrongPassword123!',
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['email'], 'alex@example.com')

        user = User.objects.get(email='alex@example.com')
        self.assertTrue(user.check_password('StrongPassword123!'))
        self.assertTrue(CandidateProfile.objects.filter(user=user).exists())

    def test_register_prevents_duplicate_email(self):
        User.objects.create_user(
            email='alex@example.com',
            name='Alex',
            password='StrongPassword123!',
        )
        url = reverse('auth-register')
        response = self.client.post(
            url,
            {
                'name': 'Alex Duplicate',
                'email': 'ALEX@example.com',
                'password': 'StrongPassword123!',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_and_protected_me_route(self):
        User.objects.create_user(
            email='alex@example.com',
            name='Alex',
            password='StrongPassword123!',
        )
        login_url = reverse('auth-login')
        me_url = reverse('auth-me')

        # Unauthenticated access to protected route should fail
        self.assertEqual(self.client.get(me_url).status_code, status.HTTP_401_UNAUTHORIZED)

        # Wrong password should fail with 401
        bad_login = self.client.post(
            login_url,
            {'email': 'alex@example.com', 'password': 'WrongPassword!'},
            format='json',
        )
        self.assertEqual(bad_login.status_code, status.HTTP_401_UNAUTHORIZED)

        # Valid login returns JWT tokens
        good_login = self.client.post(
            login_url,
            {'email': 'alex@example.com', 'password': 'StrongPassword123!'},
            format='json',
        )
        self.assertEqual(good_login.status_code, status.HTTP_200_OK)
        access_token = good_login.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        me_response = self.client.get(me_url)
        self.assertEqual(me_response.status_code, status.HTTP_200_OK)
        self.assertEqual(me_response.data['email'], 'alex@example.com')


class DemoModeSeedTests(APITestCase):
    """Verify idempotent seed_demo_data command and demo user API access."""

    def test_seed_demo_data_idempotency_and_api_flow(self):
        with self.settings(DEBUG=True):
            call_command('seed_demo_data')
            call_command('seed_demo_data')

        self.assertEqual(User.objects.filter(email='demo@careerpilot.ai').count(), 1)
        self.assertEqual(Company.objects.count(), 8)
        self.assertEqual(Opportunity.objects.filter(source='demo').count(), 14)
        self.assertEqual(MatchResult.objects.count(), 14)
        self.assertEqual(Application.objects.count(), 7)
        self.assertEqual(EmailDraft.objects.count(), 4)

        login_res = self.client.post(
            reverse('auth-login'),
            {'email': 'demo@careerpilot.ai', 'password': 'Demo@12345'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        token = login_res.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

        profile_res = self.client.get(reverse('candidate-profile-detail'))
        self.assertEqual(profile_res.status_code, status.HTTP_200_OK)
        self.assertEqual(profile_res.data['user_name'], 'Hardik Talwar')
        self.assertIn('Python', profile_res.data['skills'])

        opps_res = self.client.get(reverse('opportunities-list'))
        self.assertEqual(opps_res.status_code, status.HTTP_200_OK)
        self.assertEqual(opps_res.data['count'], 14)
        self.assertTrue(all(o['is_sample'] for o in opps_res.data['results']))

        matches_res = self.client.get(reverse('opportunities-match'))
        self.assertEqual(matches_res.status_code, status.HTTP_200_OK)
        self.assertEqual(matches_res.data['count'], 14)

        apps_res = self.client.get(reverse('applications-list'))
        self.assertEqual(apps_res.status_code, status.HTTP_200_OK)
        self.assertEqual(apps_res.data['count'], 7)

        drafts_res = self.client.get(reverse('outreach-list'))
        self.assertEqual(drafts_res.status_code, status.HTTP_200_OK)
        self.assertEqual(drafts_res.data['count'], 4)

        logs_res = self.client.get(reverse('agents-logs'))
        self.assertEqual(logs_res.status_code, status.HTTP_200_OK)
        self.assertEqual(logs_res.data['count'], 4)
