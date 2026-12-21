from django.contrib import admin

from .models import Application


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ('user', 'opportunity', 'status', 'applied_date', 'created_at')
    list_filter = ('status',)
    search_fields = ('user__email', 'opportunity__role', 'opportunity__company__name')
    readonly_fields = ('created_at', 'updated_at')
