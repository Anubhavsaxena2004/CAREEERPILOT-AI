from django.urls import path

from .views import (
    AnswerAceEvaluateView,
    AnswerAceQuestionView,
    AnswerAceSessionListView,
    NetworkContactListCreateView,
    NetworkContactUpdateView,
    NetworkDiscoverView,
    NetworkMessageGenerateView,
    NetworkMessageListView,
    NetworkMessageSendView,
    NetworkMessageUpdateView,
    NetworkSMTPStatusView,
    PathfinderBlueprintView,
    PathfinderDeleteView,
    PathfinderGenerateView,
    PathfinderSavedListView,
    PathfinderSaveView,
)

urlpatterns = [
    # Portfolio Pathfinder
    path('pathfinder/generate/', PathfinderGenerateView.as_view(), name='pathfinder-generate'),
    path('pathfinder/blueprint/', PathfinderBlueprintView.as_view(), name='pathfinder-blueprint'),
    path('pathfinder/projects/', PathfinderSavedListView.as_view(), name='pathfinder-list'),
    path('pathfinder/projects/save/', PathfinderSaveView.as_view(), name='pathfinder-save'),
    path('pathfinder/projects/<int:pk>/', PathfinderDeleteView.as_view(), name='pathfinder-delete'),
    # AnswerAce
    path('answerace/question/', AnswerAceQuestionView.as_view(), name='answerace-question'),
    path('answerace/evaluate/', AnswerAceEvaluateView.as_view(), name='answerace-evaluate'),
    path('answerace/sessions/', AnswerAceSessionListView.as_view(), name='answerace-sessions'),
    # Network Navigator
    path('network/discover/', NetworkDiscoverView.as_view(), name='network-discover'),
    path('network/contacts/', NetworkContactListCreateView.as_view(), name='network-contacts'),
    path('network/contacts/<int:pk>/', NetworkContactUpdateView.as_view(), name='network-contact-update'),
    path('network/message/generate/', NetworkMessageGenerateView.as_view(), name='network-message-generate'),
    path('network/messages/', NetworkMessageListView.as_view(), name='network-messages'),
    path('network/messages/<int:pk>/', NetworkMessageUpdateView.as_view(), name='network-message-update'),
    path('network/messages/<int:pk>/send/', NetworkMessageSendView.as_view(), name='network-message-send'),
    path('network/smtp-status/', NetworkSMTPStatusView.as_view(), name='network-smtp-status'),
]
