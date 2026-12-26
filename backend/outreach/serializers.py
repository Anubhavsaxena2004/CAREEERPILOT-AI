from rest_framework import serializers

from .models import EmailDraft


class EmailDraftSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)

    class Meta:
        model = EmailDraft
        fields = (
            'id',
            'company',
            'company_name',
            'subject',
            'body',
            'contacts',
            'status',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'company_name', 'contacts', 'status', 'created_at', 'updated_at')


class OutreachGenerateSerializer(serializers.Serializer):
    company_id = serializers.IntegerField(required=False)
    company_name = serializers.CharField(required=False, allow_blank=True, max_length=255)
    opportunity_id = serializers.IntegerField(required=False)

    def validate(self, attrs):
        if not attrs.get('company_id') and not (attrs.get('company_name') or '').strip():
            raise serializers.ValidationError('Provide either company_id or company_name.')
        return attrs


class OutreachApproveSerializer(serializers.Serializer):
    draft_id = serializers.IntegerField()
    action = serializers.ChoiceField(choices=['approve', 'reject'])
    subject = serializers.CharField(required=False, allow_blank=False, max_length=255)
    body = serializers.CharField(required=False, allow_blank=False)
