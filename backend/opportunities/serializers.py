from rest_framework import serializers

from companies.models import Company

from .models import MatchResult, Opportunity
from .services import LIVE_SOURCES


class CompanySummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ('id', 'name', 'website', 'description')


class OpportunitySerializer(serializers.ModelSerializer):
    company = CompanySummarySerializer(read_only=True)
    is_sample = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = (
            'id',
            'company',
            'role',
            'description',
            'location',
            'work_mode',
            'experience_level',
            'requirements',
            'application_url',
            'source',
            'is_sample',
            'created_at',
        )

    def get_is_sample(self, obj):
        return obj.source in ('sample', 'demo')


class OpportunitySearchSerializer(serializers.Serializer):
    preferred_roles = serializers.ListField(
        child=serializers.CharField(), required=False, default=list
    )
    skills = serializers.ListField(
        child=serializers.CharField(), required=False, default=list
    )
    location = serializers.CharField(required=False, allow_blank=True, default='')
    sources = serializers.ListField(
        child=serializers.ChoiceField(choices=[*LIVE_SOURCES, 'sample']),
        required=False,
    )
    limit = serializers.IntegerField(required=False, min_value=1, max_value=25, default=10)


class OpportunityMatchRequestSerializer(serializers.Serializer):
    opportunity_id = serializers.IntegerField(required=False)
    opportunity_ids = serializers.ListField(
        child=serializers.IntegerField(), required=False
    )


class MatchResultSerializer(serializers.ModelSerializer):
    opportunity = OpportunitySerializer(read_only=True)
    score_available = serializers.SerializerMethodField()

    class Meta:
        model = MatchResult
        fields = (
            'id',
            'opportunity',
            'score',
            'score_available',
            'matching_skills',
            'missing_skills',
            'explanation',
            'created_at',
            'updated_at',
        )

    def get_score_available(self, obj):
        return bool(obj.matching_skills or obj.missing_skills)
