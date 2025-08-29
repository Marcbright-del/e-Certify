# auditing/admin.py
from django.contrib import admin
from .models import ActivityLog

@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    """
    Admin view for ActivityLog.
    """
    list_display = ('timestamp', 'actor', 'action_type', 'target_document', 'target_user')
    list_filter = ('action_type', 'timestamp')
    search_fields = ('actor__username', 'details')
    
    # Make the log entries read-only in the admin. An audit trail should be immutable.
    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def has_add_permission(self, request):
        return False