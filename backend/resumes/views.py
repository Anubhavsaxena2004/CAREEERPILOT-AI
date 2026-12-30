from django.conf import settings
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from candidates.services import extract_profile_from_resume, fill_profile_from_resume

from .models import Resume
from .serializers import ResumeSerializer, ResumeUploadSerializer
from .services import ResumeExtractionError, compute_file_hash, extract_pdf_text


def _is_preview_request(request) -> bool:
    raw = request.data.get('preview', request.query_params.get('preview', ''))
    return str(raw).strip().lower() in ('1', 'true', 'yes')


class ResumeUploadView(APIView):
    """Upload a PDF resume, extract its text, and either preview or fill empty profile fields."""

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        serializer = ResumeUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        preview_only = _is_preview_request(request)

        uploaded_file = serializer.validated_data['file']
        file_bytes = uploaded_file.read()
        uploaded_file.seek(0)

        file_hash = compute_file_hash(file_bytes)
        existing = (
            Resume.objects.filter(user=request.user, file_hash=file_hash)
            .order_by('-uploaded_at')
            .first()
        )
        if existing and existing.extracted_text:
            data = ResumeSerializer(existing).data
            data['reused'] = True
            if preview_only:
                data['profile_fields_filled'] = []
                data['extracted_profile'] = extract_profile_from_resume(
                    request.user, existing.extracted_text
                )
            else:
                data['profile_fields_filled'] = fill_profile_from_resume(
                    request.user, existing.extracted_text
                )
            return Response(data, status=status.HTTP_200_OK)

        try:
            extracted_text = extract_pdf_text(file_bytes)
        except ResumeExtractionError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        resume = Resume.objects.create(
            user=request.user,
            file=uploaded_file if settings.STORE_RESUME_FILES else '',
            file_hash=file_hash,
            extracted_text=extracted_text,
        )
        data = ResumeSerializer(resume).data
        data['reused'] = False
        if preview_only:
            data['profile_fields_filled'] = []
            data['extracted_profile'] = extract_profile_from_resume(
                request.user, extracted_text
            )
        else:
            data['profile_fields_filled'] = fill_profile_from_resume(
                request.user, extracted_text
            )
        return Response(data, status=status.HTTP_201_CREATED)
