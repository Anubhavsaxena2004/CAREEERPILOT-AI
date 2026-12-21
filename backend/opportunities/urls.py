from django.urls import path

from .views import (
    OpportunityDetailView,
    OpportunityListView,
    OpportunityMatchView,
    OpportunitySearchView,
)

urlpatterns = [
    path('opportunities/search/', OpportunitySearchView.as_view(), name='opportunities-search'),
    path('opportunities/match/', OpportunityMatchView.as_view(), name='opportunities-match'),
    path('opportunities/<int:pk>/', OpportunityDetailView.as_view(), name='opportunities-detail'),
    path('opportunities/', OpportunityListView.as_view(), name='opportunities-list'),
]
