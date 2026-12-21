from django.urls import path

from .views import (
    ApplicationAutofillView,
    ApplicationListView,
    ApplicationStatusUpdateView,
)

urlpatterns = [
    path('application/autofill/', ApplicationAutofillView.as_view(), name='application-autofill'),
    path('applications/', ApplicationListView.as_view(), name='applications-list'),
    path('applications/<int:pk>/', ApplicationStatusUpdateView.as_view(), name='applications-update'),
]
