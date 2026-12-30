from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from .views import health_check

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health_check, name='api-health-check'),
    path('api/', include('accounts.urls')),
    path('api/', include('resumes.urls')),
    path('api/', include('candidates.urls')),
    path('api/', include('opportunities.urls')),
    path('api/', include('companies.urls')),
    path('api/', include('outreach.urls')),
    path('api/', include('applications.urls')),
    path('api/', include('agents.urls')),
    path('api/', include('career_tools.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
