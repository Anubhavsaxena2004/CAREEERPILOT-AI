import sys
from pathlib import Path

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agents.models import AgentExecution
from candidates.models import CandidateProfile
from candidates.services import candidate_for_agents
from opportunities.models import Opportunity
from workflows.models import WorkflowHistory

from .models import Application
from .serializers import (
    ApplicationAutofillRequestSerializer,
    ApplicationSerializer,
    ApplicationStatusUpdateSerializer,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.agents.application_agent import ApplicationAgent  # noqa: E402


class ApplicationAutofillView(APIView):
    """Prepare a user-reviewed application field mapping and draft Application record."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ApplicationAutofillRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        opportunity = get_object_or_404(
            Opportunity.objects.select_related('company'),
            pk=serializer.validated_data['opportunity_id'],
        )
        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)

        target_url = opportunity.application_url or 'https://example.com/apply'
        # The agent looks for a phone number and profile links on the newest resume.
        resume = request.user.resumes.exclude(extracted_text='').first()
        agent = ApplicationAgent()
        mapping_result = agent.run(
            application_url=target_url,
            candidate_profile={
                **candidate_for_agents(request.user, profile),
                'resume_text': resume.extracted_text if resume else '',
            },
        )

        application, created = Application.objects.get_or_create(
            user=request.user,
            opportunity=opportunity,
            defaults={'status': Application.Status.READY_FOR_REVIEW},
        )

        AgentExecution.objects.create(
            user=request.user,
            agent_name='application_agent',
            input_data={'opportunity_id': opportunity.id, 'application_url': target_url},
            output_data=mapping_result,
            status=AgentExecution.Status.COMPLETED,
        )
        WorkflowHistory.objects.create(
            user=request.user,
            action='application_autofill_prepared',
            result={'application_id': application.id, 'created': created},
        )

        return Response(
            {
                'application': ApplicationSerializer(application).data,
                'created': created,
                'autofill': mapping_result,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ApplicationListView(APIView):
    """List the authenticated user's tracked applications."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Application.objects.select_related(
            'opportunity', 'opportunity__company'
        ).filter(user=request.user)

        status_filter = request.query_params.get('status', '').strip()
        if status_filter:
            queryset = queryset.filter(status__iexact=status_filter)

        return Response(
            {'count': queryset.count(), 'results': ApplicationSerializer(queryset, many=True).data},
            status=status.HTTP_200_OK,
        )


class ApplicationStatusUpdateView(APIView):
    """Update status of an application owned by the authenticated user."""

    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        application = get_object_or_404(Application, pk=pk, user=request.user)
        serializer = ApplicationStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_status = serializer.validated_data['status']
        application.status = new_status
        if new_status == Application.Status.SUBMITTED and not application.applied_date:
            application.applied_date = timezone.now()
        application.save()

        WorkflowHistory.objects.create(
            user=request.user,
            action='application_status_updated',
            result={'application_id': application.id, 'status': new_status},
        )

        return Response(ApplicationSerializer(application).data, status=status.HTTP_200_OK)
