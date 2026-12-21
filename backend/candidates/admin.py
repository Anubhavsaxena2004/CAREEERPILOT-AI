from django.contrib import admin

from .models import CandidateProfile


@admin.register(CandidateProfile)
class CandidateProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'preferred_location', 'updated_at')
    search_fields = ('user__email', 'user__name', 'preferred_location')
    readonly_fields = ('created_at', 'updated_at')
