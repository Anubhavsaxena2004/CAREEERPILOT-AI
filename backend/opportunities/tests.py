from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import MatchResult, Opportunity

User = get_user_model()


class OpportunitiesAndMatchingAPITests(APITestCase):
    """Test opportunity search, deduplication, filtering, and evidence-based matching."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='opp.user@example.com',
            name='Opp User',
            password='StrongPassword123!',
        )
        self.profile = CandidateProfile.objects.create(
            user=self.user,
            skills=['Python', 'Django', 'SQL'],
            projects=[{'name': 'API Hub', 'summary': 'Built with Git'}],
            preferred_roles=['Backend Intern'],
            preferred_location='Remote',
        )
        self.client.force_authenticate(user=self.user)

    def test_sample_search_stores_deduplicates_and_marks_is_sample(self):
        url = reverse('opportunities-search')
        res1 = self.client.post(url, {'sources': ['sample']}, format='json')
        self.assertEqual(res1.status_code, status.HTTP_200_OK)
        self.assertEqual(res1.data['count'], 2)
        self.assertTrue(res1.data['opportunities'][0]['is_sample'])
        self.assertEqual(Opportunity.objects.count(), 2)

        # Running again does not duplicate rows in SQLite
        res2 = self.client.post(url, {'sources': ['sample']}, format='json')
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        self.assertEqual(Opportunity.objects.count(), 2)

    @patch('opportunities.providers.requests.get')
    def test_live_provider_normalization_and_filtering(self, mock_get):
        mock_get.return_value.status_code = 200
        mock_get.return_value.raise_for_status = lambda: None
        mock_get.return_value.json.return_value = {
            'jobs': [
                {
                    'company_name': 'LiveCorp',
                    'title': 'Python Backend Intern',
                    'description': '<p>Work with Python, Django, and Docker.</p>',
                    'candidate_required_location': 'Remote',
                    'tags': ['python', 'django'],
                    'url': 'https://livecorp.example.com/jobs/1',
                }
            ]
        }

        search_url = reverse('opportunities-search')
        res = self.client.post(search_url, {'sources': ['remotive']}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 1)
        self.assertFalse(res.data['opportunities'][0]['is_sample'])
        self.assertEqual(res.data['opportunities'][0]['source'], 'remotive')

        list_url = reverse('opportunities-list')
        filtered = self.client.get(list_url, {'q': 'Python', 'source': 'remotive'})
        self.assertEqual(filtered.status_code, status.HTTP_200_OK)
        self.assertEqual(filtered.data['count'], 1)

    def test_evidence_based_matching_calculates_score_and_skills(self):
        company = Company.objects.create(name='MatchCorp')
        opp = Opportunity.objects.create(
            company=company,
            role='Django Intern',
            location='Remote',
            requirements=['python', 'django', 'kubernetes', 'react'],
        )
        match_url = reverse('opportunities-match')
        res = self.client.post(match_url, {'opportunity_id': opp.id}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 1)

        match_data = res.data['matches'][0]
        self.assertEqual(match_data['score'], 50.0)
        self.assertEqual(sorted(match_data['matching_skills']), ['django', 'python'])
        self.assertEqual(sorted(match_data['missing_skills']), ['kubernetes', 'react'])
        self.assertIn('2 of 4', match_data['explanation'])
        self.assertEqual(MatchResult.objects.count(), 1)
