from django.urls import path

from .views import CandidateProfileDetailView, CandidateProfileUpdateView

urlpatterns = [
    path('profile/', CandidateProfileDetailView.as_view(), name='candidate-profile-detail'),
    path('profile/update/', CandidateProfileUpdateView.as_view(), name='candidate-profile-update'),
]
