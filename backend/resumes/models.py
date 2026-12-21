from django.conf import settings
from django.db import models


class Resume(models.Model):
    """Uploaded candidate resume and its extracted raw text."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='resumes',
    )
    file = models.FileField(upload_to='resumes/%Y/%m/', blank=True)
    file_hash = models.CharField(max_length=64, blank=True, db_index=True)
    extracted_text = models.TextField(blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return f'Resume({self.user.email} @ {self.uploaded_at:%Y-%m-%d})'
