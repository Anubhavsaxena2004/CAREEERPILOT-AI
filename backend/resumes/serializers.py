from rest_framework import serializers

from .models import Resume

MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


class ResumeSerializer(serializers.ModelSerializer):
    """Serialize stored Resume records."""

    class Meta:
        model = Resume
        fields = ('id', 'file', 'extracted_text', 'uploaded_at', 'updated_at')
        read_only_fields = fields


class ResumeUploadSerializer(serializers.Serializer):
    """Validate uploaded PDF resume file."""

    file = serializers.FileField()

    def validate_file(self, uploaded_file):
        filename = (uploaded_file.name or '').lower()
        if not filename.endswith('.pdf'):
            raise serializers.ValidationError('Only PDF files (.pdf) are supported.')

        if uploaded_file.size == 0:
            raise serializers.ValidationError('Uploaded PDF file is empty.')

        if uploaded_file.size > MAX_RESUME_SIZE_BYTES:
            raise serializers.ValidationError('PDF file size must not exceed 5 MB.')

        header = uploaded_file.read(5)
        uploaded_file.seek(0)
        if header != b'%PDF-':
            raise serializers.ValidationError('Invalid PDF file signature.')

        return uploaded_file
