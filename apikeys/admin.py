# apikeys/admin.py
from django.contrib import admin
from .models import APIKey

class APIKeyAdmin(admin.ModelAdmin):
    """
    Admin view for APIKey.
    """
    list_display = ('team', 'prefix', 'created_at')
    # Make fields read-only to prevent accidental changes in the admin
    readonly_fields = ('team', 'prefix', 'hashed_key', 'created_at')

admin.site.register(APIKey, APIKeyAdmin)