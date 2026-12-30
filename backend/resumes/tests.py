import tempfile
from unittest.mock import patch

import pymupdf
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from agents.models import AgentExecution
from candidates.models import CandidateProfile
from resumes.models import Resume

User = get_user_model()


def _make_pdf_bytes(text: str | None) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    if text:
        page.insert_text((72, 72), text)
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


class ResumeUploadAPITests(APITestCase):
    """Test PDF resume upload, PyMuPDF extraction, deduplication, and validation."""

    def setUp(self):
        keys = patch.dict('os.environ', {'GEMINI_API_KEY': '', 'OPENAI_API_KEY': ''})
        keys.start()
        self.addCleanup(keys.stop)
        self.user = User.objects.create_user(
            email='resume.user@example.com',
            name='Resume User',
            password='StrongPassword123!',
        )
        self.url = reverse('resume-upload')

    def test_upload_requires_authentication(self):
        pdf_file = SimpleUploadedFile('resume.pdf', _make_pdf_bytes('Hello'), content_type='application/pdf')
        response = self.client.post(self.url, {'file': pdf_file}, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_valid_pdf_upload_extracts_text_and_deduplicates(self):
        self.client.force_authenticate(user=self.user)
        pdf_bytes = _make_pdf_bytes('Alex Student\nSkills: Python, Django, React')

        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                pdf_file = SimpleUploadedFile('resume.pdf', pdf_bytes, content_type='application/pdf')
                response = self.client.post(self.url, {'file': pdf_file}, format='multipart')
                self.assertEqual(response.status_code, status.HTTP_201_CREATED)
                self.assertIn('Python, Django, React', response.data['extracted_text'])
                self.assertFalse(response.data['reused'])
                self.assertEqual(Resume.objects.filter(user=self.user).count(), 1)

                # Uploading identical PDF again reuses existing extraction
                pdf_file_dup = SimpleUploadedFile('resume.pdf', pdf_bytes, content_type='application/pdf')
                dup_response = self.client.post(self.url, {'file': pdf_file_dup}, format='multipart')
                self.assertEqual(dup_response.status_code, status.HTTP_200_OK)
                self.assertTrue(dup_response.data['reused'])
                self.assertEqual(Resume.objects.filter(user=self.user).count(), 1)

    def test_rejects_non_pdf_and_unreadable_or_empty_pdfs(self):
        self.client.force_authenticate(user=self.user)

        txt_file = SimpleUploadedFile('resume.txt', b'not a pdf', content_type='text/plain')
        self.assertEqual(
            self.client.post(self.url, {'file': txt_file}, format='multipart').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        corrupt_pdf = SimpleUploadedFile('corrupt.pdf', b'%PDF-1.4 broken', content_type='application/pdf')
        self.assertEqual(
            self.client.post(self.url, {'file': corrupt_pdf}, format='multipart').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        blank_pdf = SimpleUploadedFile('blank.pdf', _make_pdf_bytes(None), content_type='application/pdf')
        self.assertEqual(
            self.client.post(self.url, {'file': blank_pdf}, format='multipart').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def _upload(self, text):
        with tempfile.TemporaryDirectory() as tmp_media, override_settings(MEDIA_ROOT=tmp_media):
            pdf_file = SimpleUploadedFile('resume.pdf', _make_pdf_bytes(text), content_type='application/pdf')
            return self.client.post(self.url, {'file': pdf_file}, format='multipart')

    def test_upload_fills_empty_profile_fields(self):
        self.client.force_authenticate(user=self.user)
        response = self._upload('Alex Student\nSkills\nPython, Django\nProjects\nQueue App\nJan 2026')

        self.assertEqual(response.data['profile_fields_filled'], ['skills', 'preferred_roles'])
        profile = CandidateProfile.objects.get(user=self.user)
        self.assertEqual(profile.skills, ['Django', 'Python'])
        self.assertEqual(profile.preferred_roles, ['Backend Engineer'])
        # One item per resume line is too rough to store as project cards.
        self.assertEqual(profile.projects, [])
        self.assertEqual(AgentExecution.objects.get().agent_name, 'profile_agent')

    def test_upload_never_overwrites_what_the_user_entered(self):
        CandidateProfile.objects.create(user=self.user, skills=['Rust'], preferred_roles=['SRE'])
        self.client.force_authenticate(user=self.user)
        response = self._upload('Alex Student\nSkills\nPython, Django')

        self.assertEqual(response.data['profile_fields_filled'], [])
        profile = CandidateProfile.objects.get(user=self.user)
        self.assertEqual((profile.skills, profile.preferred_roles), (['Rust'], ['SRE']))

    def test_preview_upload_returns_extracted_profile_without_saving(self):
        self.client.force_authenticate(user=self.user)
        with tempfile.TemporaryDirectory() as tmp_media, override_settings(MEDIA_ROOT=tmp_media):
            pdf_file = SimpleUploadedFile(
                'resume.pdf',
                _make_pdf_bytes('Alex Student\nSkills\nPython, Django, React'),
                content_type='application/pdf',
            )
            response = self.client.post(
                self.url, {'file': pdf_file, 'preview': 'true'}, format='multipart'
            )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['profile_fields_filled'], [])
        self.assertIn('Django', response.data['extracted_profile']['skills'])
        self.assertFalse(CandidateProfile.objects.filter(user=self.user).exists())
