# auditing/models.py

from django.db import models
from django.conf import settings

class ActivityLog(models.Model):
    """
    Represents a single, immutable log entry for a significant action in the system.
    """
    # Define choices for the types of actions we want to log.
    class ActionTypes(models.TextChoices):
        USER_REGISTERED = 'USER_REGISTERED', 'User Registered'
        USER_LOGGED_IN = 'USER_LOGGED_IN', 'User Logged In'
        
        DOCUMENT_UPLOADED = 'DOCUMENT_UPLOADED', 'Document Uploaded'
        DOCUMENT_SIGNED = 'DOCUMENT_SIGNED', 'Document Signed'
        DOCUMENT_VERIFIED_SUCCESS = 'DOCUMENT_VERIFIED_SUCCESS', 'Document Verification Succeeded'
        DOCUMENT_VERIFIED_FAIL = 'DOCUMENT_VERIFIED_FAIL', 'Document Verification Failed'
        CERTIFICATE_DOWNLOADED = 'CERTIFICATE_DOWNLOADED', 'Certificate Downloaded'
        
        TEAM_CREATED = 'TEAM_CREATED', 'Team Created'
        TEAM_MEMBER_INVITED = 'TEAM_MEMBER_INVITED', 'Team Member Invited'
        TEAM_MEMBER_REMOVED = 'TEAM_MEMBER_REMOVED', 'Team Member Removed'
        
        API_KEY_CREATED = 'API_KEY_CREATED', 'API Key Created'

    # The user who performed the action. Can be null for system or unauthenticated actions.
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='activity_logs'
    )
    
    action_type = models.CharField(max_length=50, choices=ActionTypes.choices)
    
    # Optional: The document that was the target of the action.
    target_document = models.ForeignKey(
        'documents.Document', 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='audit_trails'
    )

    # Optional: The user who was the target of the action (e.g., an invited member).
    target_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='targeted_in_logs'
    )
    
    # A JSONField to store rich, contextual details (e.g., IP address, invited email).
    details = models.JSONField(default=dict)
    
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.actor} performed {self.action_type} at {self.timestamp.strftime('%Y-%m-%d %H:%M')}"

    class Meta:
        # Order logs by the most recent first by default.
        ordering = ['-timestamp']