from django.urls import path

from .views import OutreachApproveView, OutreachGenerateView, OutreachListView

urlpatterns = [
    path('outreach/generate/', OutreachGenerateView.as_view(), name='outreach-generate'),
    path('outreach/approve/', OutreachApproveView.as_view(), name='outreach-approve'),
    path('outreach/', OutreachListView.as_view(), name='outreach-list'),
]
