from rest_framework import serializers

from opportunities.serializers import OpportunitySerializer

from .models import Application


class ApplicationSerializer(serializers.ModelSerializer):
    opportunity_detail = OpportunitySerializer(source='opportunity', read_only=True)

    class Meta:
        model = Application
        fields = (
            'id',
            'opportunity',
            'opportunity_detail',
            'status',
            'applied_date',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'opportunity_detail', 'created_at', 'updated_at')


class ApplicationAutofillRequestSerializer(serializers.Serializer):
    opportunity_id = serializers.IntegerField()


class ApplicationStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Application.Status.values)
