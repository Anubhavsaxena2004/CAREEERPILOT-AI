from django.urls import path

from .views import AgentExecutionLogListView

urlpatterns = [
    path('agents/logs/', AgentExecutionLogListView.as_view(), name='agents-logs'),
]
