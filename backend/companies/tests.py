from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import Opportunity

User = get_user_model()


class CompanyResearchAPITests(APITestCase):
    """Test BeautifulSoup company research and skill comparison."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='research.user@example.com',
            name='Research User',
            password='StrongPassword123!',
        )
        CandidateProfile.objects.create(user=self.user, skills=['python', 'django'])
        self.client.force_authenticate(user=self.user)

    @patch('companies.services.requests.get')
    def test_research_company_extracts_html_and_compares_skills(self, mock_get):
        mock_get.return_value.raise_for_status = lambda: None
        mock_get.return_value.text = (
            '<html><head><title>Acme AI | Cloud Platform</title>'
            '<meta name="description" content="AI developer tools built with Python and React.">'
            '</head><body><h1>Developer Automation</h1></body></html>'
        )

        company = Company.objects.create(name='Acme AI', website='https://acme.example.com')
        opp = Opportunity.objects.create(
            company=company,
            role='Backend Intern',
            location='Remote',
            requirements=['python', 'react'],
        )

        url = reverse('company-research')
        res = self.client.post(
            url,
            {'company_id': company.id, 'opportunity_id': opp.id},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data['website_fetched'])
        self.assertIn('Acme AI | Cloud Platform', res.data['research_summary'])
        self.assertIn('python', res.data['extracted_technologies'])
        self.assertEqual(res.data['skill_comparison']['matching_skills'], ['python'])
        self.assertEqual(res.data['skill_comparison']['missing_skills'], ['react'])

    def test_research_requires_company_identifier(self):
        url = reverse('company-research')
        res = self.client.post(url, {}, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
