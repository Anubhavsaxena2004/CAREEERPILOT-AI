from rest_framework import serializers

from .models import (
    InterviewPracticeSession,
    NetworkContact,
    NetworkMessage,
    ProjectBlueprint,
)


class ProjectBlueprintSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectBlueprint
        fields = (
            'id',
            'title',
            'description',
            'problem_solved',
            'tech_stack',
            'difficulty',
            'skills_demonstrated',
            'estimated_time',
            'portfolio_impact',
            'target_role',
            'blueprint',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class PathfinderGenerateSerializer(serializers.Serializer):
    current_skills = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    learn_skills = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    target_role = serializers.CharField(required=False, allow_blank=True, default='')
    experience_level = serializers.CharField(required=False, allow_blank=True, default='Entry Level')
    interests = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    excluded_titles = serializers.ListField(child=serializers.CharField(), required=False, default=list)


class PathfinderBlueprintSerializer(serializers.Serializer):
    project = serializers.DictField()
    current_skills = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    target_role = serializers.CharField(required=False, allow_blank=True, default='')


class InterviewPracticeSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewPracticeSession
        fields = (
            'id',
            'target_role',
            'category',
            'experience_level',
            'question',
            'user_answer',
            'score',
            'evaluation',
            'attempts_count',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class AnswerAceQuestionSerializer(serializers.Serializer):
    target_role = serializers.CharField(max_length=255)
    category = serializers.ChoiceField(choices=InterviewPracticeSession.Category.values)
    experience_level = serializers.CharField(max_length=64, default='Entry Level')


class AnswerAceEvaluateSerializer(serializers.Serializer):
    session_id = serializers.IntegerField()
    user_answer = serializers.CharField(min_length=10)


class NetworkContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = NetworkContact
        fields = (
            'id',
            'name',
            'job_title',
            'company',
            'contact_type',
            'email',
            'profile_url',
            'shared_connection',
            'relevance_reason',
            'is_demo',
            'status',
            'follow_up_date',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class NetworkDiscoverSerializer(serializers.Serializer):
    company = serializers.CharField(max_length=255)
    target_role = serializers.CharField(required=False, allow_blank=True, default='')
    contact_type = serializers.ChoiceField(
        choices=NetworkContact.ContactType.values,
        required=False,
        allow_blank=True,
        default='',
    )
    shared_context = serializers.CharField(required=False, allow_blank=True, default='')


class NetworkMessageSerializer(serializers.ModelSerializer):
    contact_name = serializers.CharField(source='contact.name', read_only=True)
    contact_company = serializers.CharField(source='contact.company', read_only=True)

    class Meta:
        model = NetworkMessage
        fields = (
            'id',
            'contact',
            'contact_name',
            'contact_company',
            'message_type',
            'recipient_email',
            'subject',
            'body',
            'status',
            'sent_at',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'contact_name', 'contact_company', 'sent_at', 'created_at', 'updated_at')


class NetworkMessageGenerateSerializer(serializers.Serializer):
    contact_id = serializers.IntegerField()
    target_role = serializers.CharField(required=False, allow_blank=True, default='')
    message_type = serializers.ChoiceField(choices=NetworkMessage.MessageType.values)
