from django.db import models


class Opportunity(models.Model):
    """Discovered job or internship opportunity."""

    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='opportunities',
    )
    role = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    location = models.CharField(max_length=255, blank=True)
    work_mode = models.CharField(max_length=50, blank=True)
    experience_level = models.CharField(max_length=50, blank=True)
    requirements = models.JSONField(default=list, blank=True)
    application_url = models.URLField(max_length=500, blank=True)
    source = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'opportunities'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['company', 'role', 'location'],
                name='unique_opportunity_company_role_location',
            )
        ]

    def __str__(self):
        return f'{self.role} at {self.company.name}'


class MatchResult(models.Model):
    """Candidate-to-opportunity compatibility score and explanation."""

    profile = models.ForeignKey(
        'candidates.CandidateProfile',
        on_delete=models.CASCADE,
        related_name='match_results',
    )
    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.CASCADE,
        related_name='match_results',
    )
    score = models.FloatField(default=0.0)
    matching_skills = models.JSONField(default=list, blank=True)
    missing_skills = models.JSONField(default=list, blank=True)
    explanation = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-score', '-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['profile', 'opportunity'],
                name='unique_match_profile_opportunity',
            )
        ]

    def __str__(self):
        return f'Match({self.profile.user.email} -> {self.opportunity.role}: {self.score:.1f})'
