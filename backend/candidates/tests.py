from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from candidates.models import CandidateProfile

User = get_user_model()


class CandidateProfileAPITests(APITestCase):
    """Test GET /api/profile/ and PUT /api/profile/update/."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='profile.user@example.com',
            name='Profile User',
            password='StrongPassword123!',
        )
        self.get_url = reverse('candidate-profile-detail')
        self.update_url = reverse('candidate-profile-update')

    def test_profile_endpoints_require_authentication(self):
        self.assertEqual(self.client.get(self.get_url).status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.put(self.update_url, {}, format='json').status_code, status.HTTP_401_UNAUTHORIZED)

    def test_get_and_update_candidate_profile(self):
        self.client.force_authenticate(user=self.user)

        get_res = self.client.get(self.get_url)
        self.assertEqual(get_res.status_code, status.HTTP_200_OK)
        self.assertEqual(get_res.data['user_email'], 'profile.user@example.com')

        payload = {
            'skills': ['Python', 'Django', 'React'],
            'education': [{'school': 'State University', 'degree': 'B.S. CS'}],
            'experience': [{'company': 'Tech Lab', 'role': 'Software Intern'}],
            'projects': [{'name': 'CareerPilot AI', 'summary': 'Autonomous career agent'}],
            'preferred_roles': ['Backend Engineer Intern', 'Full-Stack Intern'],
            'preferred_location': 'Remote',
        }
        put_res = self.client.put(self.update_url, payload, format='json')
        self.assertEqual(put_res.status_code, status.HTTP_200_OK)
        self.assertEqual(put_res.data['skills'], ['Python', 'Django', 'React'])
        self.assertEqual(put_res.data['preferred_location'], 'Remote')
        self.assertEqual(CandidateProfile.objects.filter(user=self.user).count(), 1)

    def test_rejects_invalid_list_field(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.put(self.update_url, {'skills': 'Python'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
