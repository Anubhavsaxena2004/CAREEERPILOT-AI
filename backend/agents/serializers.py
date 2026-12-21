from rest_framework import serializers

from .models import AgentExecution


class AgentExecutionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgentExecution
        fields = (
            'id',
            'agent_name',
            'input_data',
            'output_data',
            'status',
            'created_at',
        )
