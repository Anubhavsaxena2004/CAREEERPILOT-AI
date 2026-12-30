from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agents.models import AgentExecution
from candidates.models import CandidateProfile

from .models import Opportunity
from .serializers import (
    MatchResultSerializer,
    OpportunityMatchRequestSerializer,
    OpportunitySearchSerializer,
    OpportunitySerializer,
)
from .services import calculate_opportunity_match, discover_and_store_opportunities


class OpportunitySearchView(APIView):
    """Search supported providers, normalize, deduplicate, and store opportunities."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = OpportunitySearchSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        roles = data.get('preferred_roles') or profile.preferred_roles or []
        skills = data.get('skills') or profile.skills or []
        location = data.get('location') or profile.preferred_location or ''

        result = discover_and_store_opportunities(
            user=request.user,
            preferred_roles=roles,
            skills=skills,
            location=location,
            sources=data.get('sources'),
            limit=data.get('limit', 10),
        )

        return Response(
            {
                'count': len(result['opportunities']),
                'query_params': result['query_params'],
                'provider_errors': result['provider_errors'],
                'opportunities': OpportunitySerializer(result['opportunities'], many=True).data,
            },
            status=status.HTTP_200_OK,
        )


class OpportunityListView(APIView):
    """List stored opportunities with optional filtering."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Opportunity.objects.select_related('company').all()

        q = request.query_params.get('q', '').strip()
        location = request.query_params.get('location', '').strip()
        source = request.query_params.get('source', '').strip()
        company = request.query_params.get('company', '').strip()

        if q:
            queryset = queryset.filter(
                Q(role__icontains=q)
                | Q(description__icontains=q)
                | Q(company__name__icontains=q)
            )
        if location:
            queryset = queryset.filter(location__icontains=location)
        if source:
            if source.lower() == 'sample':
                queryset = queryset.filter(
                    Q(source__iexact='sample') | Q(source__iexact='demo')
                )
            else:
                queryset = queryset.filter(source__iexact=source)
        if company:
            queryset = queryset.filter(company__name__icontains=company)

        serializer = OpportunitySerializer(queryset, many=True)
        return Response({'count': queryset.count(), 'results': serializer.data}, status=status.HTTP_200_OK)


class OpportunityDetailView(APIView):
    """Retrieve a single stored opportunity by ID."""

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        opportunity = get_object_or_404(Opportunity.objects.select_related('company'), pk=pk)
        return Response(OpportunitySerializer(opportunity).data, status=status.HTTP_200_OK)


class OpportunityMatchView(APIView):
    """Retrieve saved match results or calculate evidence-based match scores."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        matches = (
            profile.match_results.select_related('opportunity', 'opportunity__company')
            .order_by('-score', '-created_at')
        )
        return Response(
            {
                'count': matches.count(),
                'matches': MatchResultSerializer(matches, many=True).data,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = OpportunityMatchRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        opp_ids = list(data.get('opportunity_ids') or [])
        if data.get('opportunity_id'):
            opp_ids.append(data['opportunity_id'])

        if opp_ids:
            opportunities = Opportunity.objects.select_related('company').filter(id__in=opp_ids)
        else:
            opportunities = Opportunity.objects.select_related('company').all()[:25]

        matches = [calculate_opportunity_match(profile, opp) for opp in opportunities]
        matches.sort(key=lambda m: m.score, reverse=True)

        AgentExecution.objects.create(
            user=request.user,
            agent_name='matching_service',
            input_data={'opportunity_ids': [o.id for o in opportunities]},
            output_data={'matched_count': len(matches)},
            status=AgentExecution.Status.COMPLETED,
        )

        return Response(
            {
                'count': len(matches),
                'matches': MatchResultSerializer(matches, many=True).data,
            },
            status=status.HTTP_200_OK,
        )
