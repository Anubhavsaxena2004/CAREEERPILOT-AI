from django.contrib import admin

from .models import AgentExecution


@admin.register(AgentExecution)
class AgentExecutionAdmin(admin.ModelAdmin):
    list_display = ('agent_name', 'user', 'status', 'created_at')
    list_filter = ('agent_name', 'status')
    search_fields = ('agent_name', 'user__email')
    readonly_fields = ('created_at', 'updated_at')
