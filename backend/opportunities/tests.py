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
            'data': [
                {
                    'company_name': 'LiveCorp',
                    'title': 'Python Backend Intern',
                    'description': '<p>Work with Python, Django, and Docker.</p>',
                    'location': 'Remote',
                    'tags': ['python', 'django'],
                    'url': 'https://livecorp.example.com/jobs/1',
                }
            ]
        }

        search_url = reverse('opportunities-search')
        res = self.client.post(search_url, {'sources': ['arbeitnow']}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 1)
        self.assertFalse(res.data['opportunities'][0]['is_sample'])
        self.assertEqual(res.data['opportunities'][0]['source'], 'arbeitnow')

        list_url = reverse('opportunities-list')
        filtered = self.client.get(list_url, {'q': 'Python', 'source': 'arbeitnow'})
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

    @patch('opportunities.services.DiscoveryAgent.run')
    def test_discovery_agent_results_are_stored_with_provider_errors(self, mock_run):
        mock_run.return_value = {
            'opportunities': [
                {
                    'company_name': 'Agent Corp',
                    'company_website': '',
                    'role': 'Python Intern',
                    'description': 'Build Django APIs.',
                    'location': 'work from home',
                    'requirements': ['django', 'python'],
                    'application_url': 'https://agentcorp.example.com/jobs/1',
                    'source': 'jooble',
                    'is_sample': False,
                }
            ],
            'provider_errors': {'adzuna': 'Not configured. Add its API key to .env.'},
        }

        res = self.client.post(
            reverse('opportunities-search'),
            {'sources': ['adzuna', 'jooble'], 'location': 'Remote / India', 'limit': 5},
            format='json',
        )

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_run.call_args.kwargs['sources'], ['adzuna', 'jooble'])
        self.assertEqual(mock_run.call_args.kwargs['max_results'], 5)
        self.assertEqual(res.data['provider_errors'], mock_run.return_value['provider_errors'])
        self.assertEqual(res.data['count'], 1)
        stored = Opportunity.objects.get(source='jooble')
        self.assertEqual((stored.role, stored.company.name), ('Python Intern', 'Agent Corp'))

    @patch('opportunities.services.DiscoveryAgent.run')
    def test_discovery_agent_is_not_called_for_other_sources(self, mock_run):
        self.client.post(reverse('opportunities-search'), {'sources': ['sample']}, format='json')
        mock_run.assert_not_called()

    def test_skill_alias_normalization_and_missing_requirements(self):
        self.profile.skills = ['React.js', 'Git and GitHub', 'REST APIs', 'JavaScript (ES6+)']
        self.profile.save()

        company = Company.objects.create(name='AliasCorp')
        opp_with_reqs = Opportunity.objects.create(
            company=company,
            role='Frontend Intern',
            location='Remote',
            requirements=['React', 'Git', 'REST', 'JavaScript'],
        )
        opp_no_reqs = Opportunity.objects.create(
            company=company,
            role='General Fellow',
            location='Remote',
            description='Join our team for a general summer fellowship.',
            requirements=[],
        )

        res = self.client.post(
            reverse('opportunities-match'),
            {'opportunity_ids': [opp_with_reqs.id, opp_no_reqs.id]},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        by_role = {m['opportunity']['role']: m for m in res.data['matches']}

        self.assertEqual(by_role['Frontend Intern']['score'], 100.0)
        self.assertTrue(by_role['Frontend Intern']['score_available'])
        self.assertFalse(by_role['General Fellow']['score_available'])
