# auditing/log_helpers.py

from .models import ActivityLog

def log_activity(actor, action_type, target_document=None, target_user=None, details=None):
    """
    A helper function to create an ActivityLog entry.
    """
    if details is None:
        details = {}
        
    ActivityLog.objects.create(
        actor=actor,
        action_type=action_type,
        target_document=target_document,
        target_user=target_user,
        details=details
    )