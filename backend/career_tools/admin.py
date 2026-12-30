from django.contrib import admin

from .models import (
    InterviewPracticeSession,
    NetworkContact,
    NetworkMessage,
    ProjectBlueprint,
)


@admin.register(ProjectBlueprint)
class ProjectBlueprintAdmin(admin.ModelAdmin):
    list_display = ('title', 'user', 'difficulty', 'target_role', 'created_at')
    search_fields = ('title', 'user__email', 'target_role')


@admin.register(InterviewPracticeSession)
class InterviewPracticeSessionAdmin(admin.ModelAdmin):
    list_display = ('target_role', 'category', 'user', 'score', 'attempts_count', 'updated_at')
    list_filter = ('category', 'experience_level')
    search_fields = ('target_role', 'user__email')


@admin.register(NetworkContact)
class NetworkContactAdmin(admin.ModelAdmin):
    list_display = ('name', 'company', 'contact_type', 'status', 'follow_up_date', 'is_demo')
    list_filter = ('contact_type', 'status', 'is_demo')
    search_fields = ('name', 'company', 'user__email')


@admin.register(NetworkMessage)
class NetworkMessageAdmin(admin.ModelAdmin):
    list_display = ('contact', 'message_type', 'status', 'sent_at', 'updated_at')
    list_filter = ('message_type', 'status')
    search_fields = ('contact__name', 'subject', 'user__email')
