from django.contrib import admin

from .models import MatchResult, Opportunity


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ('role', 'company', 'location', 'source', 'created_at')
    list_filter = ('source', 'location')
    search_fields = ('role', 'company__name', 'location')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(MatchResult)
class MatchResultAdmin(admin.ModelAdmin):
    list_display = ('profile', 'opportunity', 'score', 'created_at')
    list_filter = ('score',)
    search_fields = ('profile__user__email', 'opportunity__role', 'opportunity__company__name')
    readonly_fields = ('created_at', 'updated_at')
