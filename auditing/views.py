# auditing/views.py

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from .models import ActivityLog
from .serializers import ActivityLogSerializer # We'll create this next

class AuditTrailView(generics.ListAPIView):
    """
    API view to list all activity logs relevant to the authenticated user.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = ActivityLogSerializer

    def get_queryset(self):
        """
        This view should return a list of logs where the user is either
        the actor or the target, or related to documents they own.
        """
        user = self.request.user
        # Find all documents owned by the user
        user_docs = user.documents.values_list('id', flat=True)

        # Q objects allow for complex queries (e.g., using OR)
        return ActivityLog.objects.filter(
            Q(actor=user) | 
            Q(target_user=user) |
            Q(target_document__in=list(user_docs))
        ).select_related('actor', 'target_document', 'target_user')