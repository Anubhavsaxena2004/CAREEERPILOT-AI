from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from opportunities.services import calculate_opportunity_match

from .models import CandidateProfile
from .serializers import CandidateProfileSerializer


class CandidateProfileDetailView(APIView):
    """Retrieve the authenticated user's reusable CandidateProfile."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        serializer = CandidateProfileSerializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)


class CandidateProfileUpdateView(APIView):
    """Update the authenticated user's CandidateProfile."""

    permission_classes = [IsAuthenticated]

    def put(self, request):
        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        serializer = CandidateProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        for existing_match in profile.match_results.select_related('opportunity').all():
            calculate_opportunity_match(profile, existing_match.opportunity)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        return self.put(request)
