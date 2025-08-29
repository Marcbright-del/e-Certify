# documents/admin.py

from django.contrib import admin
from .models import Document

class DocumentAdmin(admin.ModelAdmin):
    """
    This class customizes the admin interface for the Document model.
    """
    # These are the fields that will be shown in the list of all documents.
    list_display = ('id', 'user', 'status', 'created_at')
    
    # This adds a sidebar to filter the list by status or user.
    list_filter = ('status', 'user')
    
    # This adds a search bar to search by the user's name or the document's hash.
    search_fields = ('user__username', 'file_hash')
    
    # This makes certain fields read-only so they cannot be accidentally changed in the admin.
    readonly_fields = ('user', 'file_hash', 'signature', 'created_at', 'updated_at')

# This line registers the Document model with its custom admin options.
admin.site.register(Document, DocumentAdmin)