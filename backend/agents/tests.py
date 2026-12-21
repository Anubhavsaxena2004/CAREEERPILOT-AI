from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from agents.models import AgentExecution

User = get_user_model()


class AgentLogsAPITests(APITestCase):
    """Test GET /api/agents/logs/ and per-user data isolation."""

    def test_logs_isolated_per_user(self):
        user_a = User.objects.create_user(
            email='loga@example.com', name='Log A', password='StrongPassword123!'
        )
        user_b = User.objects.create_user(
            email='logb@example.com', name='Log B', password='StrongPassword123!'
        )
        AgentExecution.objects.create(
            user=user_a, agent_name='profile_agent', status=AgentExecution.Status.COMPLETED
        )
        AgentExecution.objects.create(
            user=user_b, agent_name='research_agent', status=AgentExecution.Status.COMPLETED
        )

        self.client.force_authenticate(user=user_a)
        res = self.client.get(reverse('agents-logs'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['count'], 1)
        self.assertEqual(res.data['results'][0]['agent_name'], 'profile_agent')
