# documents/serializers.py

from rest_framework import serializers
from .models import Document

from users.models import CustomUser

class DocumentSerializer(serializers.ModelSerializer):
    """
    Serializer for the Document model.
    """
    class Meta:
        model = Document
        # We'll show these fields in the API response.
        # 'user' will be read-only as it's set automatically from the request.
        fields = ['id', 'user','title', 'file_hash', 'signature', 'status', 'created_at', 'fraud_analysis']
        read_only_fields = ['user', 'file_hash', 'signature', 'fraud_analysis']


class DocumentSignSerializer(serializers.Serializer):
    password = serializers.CharField()