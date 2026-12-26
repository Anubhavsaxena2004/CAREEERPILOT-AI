from django.conf import settings
from django.db import models


class EmailDraft(models.Model):
    """AI-generated cold email draft requiring explicit user approval before sending."""

    class Status(models.TextChoices):
        PENDING_APPROVAL = 'pending_approval', 'Pending Approval'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
        SENT = 'sent', 'Sent'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='email_drafts',
    )
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='email_drafts',
    )
    subject = models.CharField(max_length=255)
    body = models.TextField()
    # People the email could go to, suggested by the outreach agent.
    contacts = models.JSONField(default=list, blank=True)
    status = models.CharField(
        max_length=32,
        choices=Status.choices,
        default=Status.PENDING_APPROVAL,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'company', 'subject'],
                name='unique_email_draft_user_company_subject',
            )
        ]

    def __str__(self):
        return f'EmailDraft({self.user.email} -> {self.company.name}: {self.status})'
