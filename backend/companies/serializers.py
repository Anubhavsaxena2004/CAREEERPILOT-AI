from rest_framework import serializers

from .models import Company


class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ('id', 'name', 'website', 'description', 'created_at', 'updated_at')


class CompanyResearchRequestSerializer(serializers.Serializer):
    company_id = serializers.IntegerField(required=False)
    company_name = serializers.CharField(required=False, allow_blank=True, max_length=255)
    website = serializers.URLField(required=False, allow_blank=True)
    opportunity_id = serializers.IntegerField(required=False)

    def validate(self, attrs):
        if not attrs.get('company_id') and not (attrs.get('company_name') or '').strip():
            raise serializers.ValidationError('Provide either company_id or company_name.')
        return attrs
