from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import Opportunity

from .models import EmailDraft
from .serializers import (
    EmailDraftSerializer,
    OutreachApproveSerializer,
    OutreachGenerateSerializer,
)
from .services import generate_email_draft, review_email_draft


class OutreachGenerateView(APIView):
    """Generate a personalized EmailDraft requiring user approval."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = OutreachGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data.get('company_id'):
            company = get_object_or_404(Company, pk=data['company_id'])
        else:
            company, _ = Company.objects.get_or_create(name=data['company_name'].strip())

        opportunity = None
        if data.get('opportunity_id'):
            opportunity = get_object_or_404(Opportunity, pk=data['opportunity_id'])

        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        draft = generate_email_draft(
            user=request.user,
            profile=profile,
            company=company,
            opportunity=opportunity,
        )
        return Response(EmailDraftSerializer(draft).data, status=status.HTTP_201_CREATED)


class OutreachApproveView(APIView):
    """Explicitly approve or reject a generated EmailDraft."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = OutreachApproveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        draft = get_object_or_404(EmailDraft, pk=data['draft_id'], user=request.user)
        updated = review_email_draft(
            user=request.user,
            draft=draft,
            action=data['action'],
            subject=data.get('subject'),
            body=data.get('body'),
        )
        return Response(EmailDraftSerializer(updated).data, status=status.HTTP_200_OK)


class OutreachListView(APIView):
    """List the authenticated user's EmailDraft records."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        drafts = EmailDraft.objects.select_related('company').filter(user=request.user)
        return Response(
            {'count': drafts.count(), 'results': EmailDraftSerializer(drafts, many=True).data},
            status=status.HTTP_200_OK,
        )
