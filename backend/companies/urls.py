from django.urls import path

from .views import CompanyListView, CompanyResearchView

urlpatterns = [
    path('company/research/', CompanyResearchView.as_view(), name='company-research'),
    path('companies/', CompanyListView.as_view(), name='company-list'),
]
