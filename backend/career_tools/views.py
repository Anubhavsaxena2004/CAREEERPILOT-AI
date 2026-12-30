import sys
from pathlib import Path

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agents.models import AgentExecution
from candidates.models import CandidateProfile

from .contacts_data import get_demo_contacts
from .email_service import SMTPDeliveryError, send_approved_network_email, verify_smtp_connection
from .models import (
    InterviewPracticeSession,
    NetworkContact,
    NetworkMessage,
    ProjectBlueprint,
)
from .serializers import (
    AnswerAceEvaluateSerializer,
    AnswerAceQuestionSerializer,
    InterviewPracticeSessionSerializer,
    NetworkContactSerializer,
    NetworkDiscoverSerializer,
    NetworkMessageGenerateSerializer,
    NetworkMessageSerializer,
    PathfinderBlueprintSerializer,
    PathfinderGenerateSerializer,
    ProjectBlueprintSerializer,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.services.career_tools import (  # noqa: E402
    evaluate_interview_answer,
    generate_interview_question,
    generate_network_message,
    generate_project_blueprint,
    generate_project_ideas,
)


# ---------------------------------------------------------------------------
# 1. PORTFOLIO PATHFINDER
# ---------------------------------------------------------------------------

class PathfinderGenerateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PathfinderGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        current_skills = data.get('current_skills') or profile.skills or []
        target_role = data.get('target_role') or (
            profile.preferred_roles[0] if profile.preferred_roles else 'Software Engineer'
        )

        saved_titles = list(
            ProjectBlueprint.objects.filter(user=request.user).values_list('title', flat=True)[:20]
        )
        excluded_titles = list(dict.fromkeys((data.get('excluded_titles') or []) + saved_titles))

        result = generate_project_ideas(
            current_skills=current_skills,
            learn_skills=data.get('learn_skills') or [],
            target_role=target_role,
            experience_level=data.get('experience_level') or 'Entry Level',
            interests=data.get('interests') or [],
            excluded_titles=excluded_titles,
        )
        AgentExecution.objects.create(
            user=request.user,
            agent_name='portfolio_pathfinder',
            input_data={'target_role': target_role, 'skills_count': len(current_skills)},
            output_data={'projects_count': len(result['projects'])},
            status=AgentExecution.Status.COMPLETED,
        )
        return Response(result, status=status.HTTP_200_OK)


class PathfinderBlueprintView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PathfinderBlueprintSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        current_skills = data.get('current_skills') or profile.skills or []
        blueprint = generate_project_blueprint(
            project=data['project'],
            current_skills=current_skills,
            target_role=data.get('target_role') or '',
        )
        return Response({'blueprint': blueprint}, status=status.HTTP_200_OK)


class PathfinderSavedListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        projects = ProjectBlueprint.objects.filter(user=request.user)
        return Response(
            {'count': projects.count(), 'results': ProjectBlueprintSerializer(projects, many=True).data},
            status=status.HTTP_200_OK,
        )


class PathfinderSaveView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ProjectBlueprintSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save(user=request.user)
        return Response(ProjectBlueprintSerializer(instance).data, status=status.HTTP_201_CREATED)


class PathfinderDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        project = get_object_or_404(ProjectBlueprint, pk=pk, user=request.user)
        project.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# 2. ANSWERACE
# ---------------------------------------------------------------------------

class AnswerAceQuestionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = AnswerAceQuestionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)
        previous_questions = list(
            InterviewPracticeSession.objects.filter(
                user=request.user,
                category=data['category'],
            ).values_list('question', flat=True)[:15]
        )
        question = generate_interview_question(
            target_role=data['target_role'],
            category=data['category'],
            experience_level=data['experience_level'],
            candidate_skills=profile.skills or [],
            excluded_questions=previous_questions,
        )
        session = InterviewPracticeSession.objects.create(
            user=request.user,
            target_role=data['target_role'],
            category=data['category'],
            experience_level=data['experience_level'],
            question=question,
        )
        return Response(InterviewPracticeSessionSerializer(session).data, status=status.HTTP_201_CREATED)


class AnswerAceEvaluateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = AnswerAceEvaluateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        session = get_object_or_404(
            InterviewPracticeSession, pk=data['session_id'], user=request.user
        )
        evaluation = evaluate_interview_answer(
            question=session.question,
            user_answer=data['user_answer'],
            target_role=session.target_role,
            category=session.category,
            experience_level=session.experience_level,
        )
        session.user_answer = data['user_answer']
        session.score = evaluation['score']
        session.evaluation = evaluation
        session.attempts_count += 1
        session.save()

        AgentExecution.objects.create(
            user=request.user,
            agent_name='answer_ace',
            input_data={'session_id': session.id, 'category': session.category},
            output_data={'score': session.score},
            status=AgentExecution.Status.COMPLETED,
        )
        return Response(InterviewPracticeSessionSerializer(session).data, status=status.HTTP_200_OK)


class AnswerAceSessionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = InterviewPracticeSession.objects.filter(user=request.user)[:30]
        return Response(
            {'count': len(sessions), 'results': InterviewPracticeSessionSerializer(sessions, many=True).data},
            status=status.HTTP_200_OK,
        )


# ---------------------------------------------------------------------------
# 3. NETWORK NAVIGATOR
# ---------------------------------------------------------------------------

class NetworkDiscoverView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = NetworkDiscoverSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        contacts = get_demo_contacts(
            company=data['company'],
            target_role=data.get('target_role', ''),
            contact_type=data.get('contact_type', ''),
            shared_context=data.get('shared_context', ''),
        )
        return Response({'contacts': contacts, 'is_demo': True}, status=status.HTTP_200_OK)


class NetworkContactListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        contacts = NetworkContact.objects.filter(user=request.user)
        return Response(
            {'count': contacts.count(), 'results': NetworkContactSerializer(contacts, many=True).data},
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = NetworkContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contact, created = NetworkContact.objects.get_or_create(
            user=request.user,
            name=serializer.validated_data['name'],
            company=serializer.validated_data['company'],
            defaults=serializer.validated_data,
        )
        return Response(
            NetworkContactSerializer(contact).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class NetworkContactUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        contact = get_object_or_404(NetworkContact, pk=pk, user=request.user)
        serializer = NetworkContactSerializer(contact, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class NetworkMessageGenerateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = NetworkMessageGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        contact = get_object_or_404(NetworkContact, pk=data['contact_id'], user=request.user)
        profile, _ = CandidateProfile.objects.get_or_create(user=request.user)

        generated = generate_network_message(
            candidate_name=request.user.name or request.user.email,
            candidate_skills=profile.skills or [],
            candidate_projects=profile.projects or [],
            contact={
                'name': contact.name,
                'job_title': contact.job_title,
                'company': contact.company,
                'shared_connection': contact.shared_connection,
            },
            target_role=data.get('target_role') or (
                profile.preferred_roles[0] if profile.preferred_roles else ''
            ),
            message_type=data['message_type'],
        )
        msg = NetworkMessage.objects.create(
            user=request.user,
            contact=contact,
            message_type=data['message_type'],
            recipient_email=contact.email,
            subject=generated['subject'],
            body=generated['body'],
            status=NetworkMessage.Status.DRAFT,
        )
        AgentExecution.objects.create(
            user=request.user,
            agent_name='network_navigator',
            input_data={'contact_id': contact.id, 'message_type': data['message_type']},
            output_data={'message_id': msg.id},
            status=AgentExecution.Status.COMPLETED,
        )
        return Response(NetworkMessageSerializer(msg).data, status=status.HTTP_201_CREATED)


class NetworkMessageListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        msgs = NetworkMessage.objects.select_related('contact').filter(user=request.user)
        return Response(
            {'count': msgs.count(), 'results': NetworkMessageSerializer(msgs, many=True).data},
            status=status.HTTP_200_OK,
        )


class NetworkMessageUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        msg = get_object_or_404(NetworkMessage, pk=pk, user=request.user)
        serializer = NetworkMessageSerializer(msg, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class NetworkMessageSendView(APIView):
    """Explicit user-approved send action (SMTP email or mark LinkedIn DM sent)."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        msg = get_object_or_404(NetworkMessage, pk=pk, user=request.user)
        recipient = (request.data.get('recipient_email') or msg.recipient_email or '').strip()
        subject = (request.data.get('subject') or msg.subject or '').strip()
        body = (request.data.get('body') or msg.body or '').strip()
        mode = request.data.get('mode', 'email')

        msg.recipient_email = recipient
        msg.subject = subject
        msg.body = body

        delivery = {'sent': True, 'delivery_mode': 'marked_sent'}
        if mode == 'email':
            try:
                delivery = send_approved_network_email(
                    recipient_email=recipient,
                    subject=subject,
                    body=body,
                    html_body=request.data.get('html_body'),
                )
            except SMTPDeliveryError as exc:
                return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
            except Exception as exc:
                return Response({'detail': f'Unexpected email error: {type(exc).__name__}'}, status=status.HTTP_502_BAD_GATEWAY)

        msg.status = NetworkMessage.Status.SENT
        msg.sent_at = timezone.now()
        msg.save()

        if msg.contact.status == NetworkContact.Status.SAVED:
            msg.contact.status = NetworkContact.Status.CONTACTED
            msg.contact.save(update_fields=['status', 'updated_at'])

        return Response(
            {'message': NetworkMessageSerializer(msg).data, 'delivery': delivery},
            status=status.HTTP_200_OK,
        )


class NetworkSMTPStatusView(APIView):
    """Verify configured SMTP connection without exposing credentials."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(verify_smtp_connection(), status=status.HTTP_200_OK)
