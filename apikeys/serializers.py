# apikeys/serializers.py

from rest_framework import serializers

class APIKeySerializer(serializers.Serializer):
    """
    Serializer to display a newly generated API key.
    This is a read-only serializer.
    """
    api_key = serializers.CharField(read_only=True)