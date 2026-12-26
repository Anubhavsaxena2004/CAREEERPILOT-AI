from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from candidates.models import CandidateProfile
from opportunities.models import Opportunity

from .models import Company
from .serializers import CompanyResearchRequestSerializer, CompanySerializer
from .services import research_company


class CompanyResearchView(APIView):
    """Research a company's public web presence and store findings."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CompanyResearchRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        company_name = (data.get('company_name') or '').strip()
        website = (data.get('website') or '').strip()
        if data.get('company_id'):
            company = get_object_or_404(Company, pk=data['company_id'])
            company_name = company.name
            website = website or company.website

        opportunity = None
        if data.get('opportunity_id'):
            opportunity = get_object_or_404(Opportunity, pk=data['opportunity_id'])

        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        result = research_company(
            user=request.user,
            company_name=company_name,
            website=website,
            opportunity=opportunity,
            profile=profile,
        )

        return Response(
            {
                'company': CompanySerializer(result['company']).data,
                'research_summary': result['research_summary'],
                'website_fetched': result['website_fetched'],
                'extracted_technologies': result['extracted_technologies'],
                'headings': result['headings'],
                'fetch_note': result['fetch_note'],
                'skill_comparison': result['skill_comparison'],
                'research': result['research'],
            },
            status=status.HTTP_200_OK,
        )


class CompanyListView(APIView):
    """List researched companies."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        companies = Company.objects.all()
        return Response(
            {'count': companies.count(), 'results': CompanySerializer(companies, many=True).data},
            status=status.HTTP_200_OK,
        )
