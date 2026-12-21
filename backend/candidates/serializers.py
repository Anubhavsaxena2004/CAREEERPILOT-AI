from rest_framework import serializers

from .models import CandidateProfile


class CandidateProfileSerializer(serializers.ModelSerializer):
    """Serialize and validate the authenticated user's CandidateProfile."""

    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.CharField(source='user.name', read_only=True)

    class Meta:
        model = CandidateProfile
        fields = (
            'id',
            'user_name',
            'user_email',
            'skills',
            'education',
            'experience',
            'projects',
            'preferred_roles',
            'preferred_location',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'user_name', 'user_email', 'created_at', 'updated_at')

    def _validate_list_field(self, value, field_name):
        if not isinstance(value, list):
            raise serializers.ValidationError(f'{field_name} must be a JSON list.')
        return value

    def validate_skills(self, value):
        return self._validate_list_field(value, 'skills')

    def validate_education(self, value):
        return self._validate_list_field(value, 'education')

    def validate_experience(self, value):
        return self._validate_list_field(value, 'experience')

    def validate_projects(self, value):
        return self._validate_list_field(value, 'projects')

    def validate_preferred_roles(self, value):
        return self._validate_list_field(value, 'preferred_roles')
