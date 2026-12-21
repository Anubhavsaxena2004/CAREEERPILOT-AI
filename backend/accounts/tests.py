from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from candidates.models import CandidateProfile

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
