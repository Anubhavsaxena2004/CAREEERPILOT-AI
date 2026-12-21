from django.conf import settings
from django.db import models


class Application(models.Model):
    """Tracked job or internship application for a user and opportunity."""

    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        READY_FOR_REVIEW = 'ready_for_review', 'Ready for Review'
        PENDING = 'pending', 'Pending'
        SUBMITTED = 'submitted', 'Submitted'
        CONTACTED = 'contacted', 'Contacted'
        INTERVIEW = 'interview', 'Interview'
        REJECTED = 'rejected', 'Rejected'
        OFFER = 'offer', 'Offer'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='applications',
    )
    opportunity = models.ForeignKey(
        'opportunities.Opportunity',
        on_delete=models.CASCADE,
        related_name='applications',
    )
    status = models.CharField(
        max_length=32,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    applied_date = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'opportunity'],
                name='unique_application_user_opportunity',
            )
        ]

    def __str__(self):
        return f'Application({self.user.email} -> {self.opportunity.role}: {self.status})'
