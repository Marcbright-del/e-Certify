# auditing/serializers.py

from rest_framework import serializers
from .models import ActivityLog
from users.serializers import UserProfileSerializer

class ActivityLogSerializer(serializers.ModelSerializer):
    """
    Serializer for the ActivityLog model.
    """
    # Use nested serializers for better readability on the frontend
    actor = UserProfileSerializer(read_only=True)
    target_user = UserProfileSerializer(read_only=True)

    class Meta:
        model = ActivityLog
        fields = [
            'id', 
            'actor', 
            'action_type', 
            'target_document', 
            'target_user', 
            'details', 
            'timestamp'
        ]