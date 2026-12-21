from django.contrib import admin

from .models import EmailDraft


@admin.register(EmailDraft)
class EmailDraftAdmin(admin.ModelAdmin):
    list_display = ('user', 'company', 'subject', 'status', 'created_at')
    list_filter = ('status',)
    search_fields = ('user__email', 'company__name', 'subject')
    readonly_fields = ('created_at', 'updated_at')
