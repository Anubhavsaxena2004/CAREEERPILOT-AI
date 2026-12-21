from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AgentExecution
from .serializers import AgentExecutionSerializer


class AgentExecutionLogListView(APIView):
    """Retrieve agent execution logs belonging to the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        logs = AgentExecution.objects.filter(user=request.user)[:50]
        return Response(
            {'count': len(logs), 'results': AgentExecutionSerializer(logs, many=True).data},
            status=status.HTTP_200_OK,
        )
