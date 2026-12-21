from django.contrib import admin

from .models import WorkflowHistory


@admin.register(WorkflowHistory)
class WorkflowHistoryAdmin(admin.ModelAdmin):
    list_display = ('user', 'action', 'timestamp')
    search_fields = ('user__email', 'action')
    readonly_fields = ('timestamp', 'updated_at')
