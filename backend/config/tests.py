from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase


class HealthCheckTests(APITestCase):
    """Verify core backend API health endpoint."""

    def test_health_check_returns_ok(self):
        url = reverse('api-health-check')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.json(),
            {
                'status': 'ok',
                'service': 'careerpilot-backend',
                'database': 'sqlite',
            },
        )
