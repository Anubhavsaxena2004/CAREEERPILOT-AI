from unittest.mock import AsyncMock, patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from agents.models import AgentExecution
from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import Opportunity

User = get_user_model()


FETCH_PAGES = 'ai_engine.agents.research_agent.fetch_company_pages'
NO_KEYS = {'BRAVE_SEARCH_API_KEY': '', 'TAVILY_API_KEY': '', 'GEMINI_API_KEY': ''}


def _page(html: str, url: str):
    from ai_engine.services.research.scraper import parse_html_page

    return parse_html_page(html, url)[0]


class CompanyResearchAPITests(APITestCase):
    """Test research agent results, skill comparison, and stored summaries."""

    def setUp(self):
        keys = patch.dict('os.environ', NO_KEYS)
        keys.start()
        self.addCleanup(keys.stop)
        self.user = User.objects.create_user(
            email='research.user@example.com',
            name='Research User',
            password='StrongPassword123!',
        )
        CandidateProfile.objects.create(user=self.user, skills=['python', 'django'])
        self.client.force_authenticate(user=self.user)

    def test_research_company_extracts_html_and_compares_skills(self):
        page = _page(
            '<html><head><title>Acme AI | Cloud Platform</title>'
            '<meta name="description" content="AI developer tools built with Python and React.">'
            '</head><body><h1>Developer Automation</h1></body></html>',
            'https://acme.example.com/',
        )

        company = Company.objects.create(name='Acme AI', website='https://acme.example.com')
        opp = Opportunity.objects.create(
            company=company,
            role='Backend Intern',
            location='Remote',
            requirements=['python', 'react'],
        )

        url = reverse('company-research')
        with patch(FETCH_PAGES, AsyncMock(return_value=[page])):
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
        self.assertEqual(res.data['research']['matching_skills'], ['Python'])

    def test_unreachable_website_keeps_the_earlier_summary(self):
        company = Company.objects.create(
            name='Offline Co', website='https://offline.example.com', description='Earlier summary.'
        )
        with patch(FETCH_PAGES, AsyncMock(side_effect=ValueError('unreachable'))):
            res = self.client.post(
                reverse('company-research'), {'company_id': company.id}, format='json'
            )

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(res.data['website_fetched'])
        self.assertIn('Website fetch failed', res.data['fetch_note'])
        company.refresh_from_db()
        self.assertEqual(company.description, 'Earlier summary.')
        self.assertEqual(AgentExecution.objects.get().status, AgentExecution.Status.FAILED)

    def test_finding_nothing_is_reported_but_not_saved_as_a_summary(self):
        res = self.client.post(reverse('company-research'), {'company_name': 'Unknown Co'}, format='json')

        self.assertIn('Limited public information', res.data['research_summary'])
        self.assertEqual(Company.objects.get(name='Unknown Co').description, '')

    def test_research_requires_company_identifier(self):
        url = reverse('company-research')
        res = self.client.post(url, {}, format='json')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
