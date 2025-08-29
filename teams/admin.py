# teams/admin.py

from django.contrib import admin
from .models import Team, TeamMembership

class TeamMembershipInline(admin.TabularInline):
    """
    Allows editing TeamMembership records directly within the Team admin page.
    """
    model = TeamMembership
    extra = 1  # Show one extra blank row for adding new members
    autocomplete_fields = ['user'] # Use a search box for users instead of a dropdown

@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    list_display = ('name', 'owner', 'created_at')
    search_fields = ('name', 'owner__username')
    list_filter = ('created_at',)
    
    # Add the inline editor for memberships
    inlines = [TeamMembershipInline]

@admin.register(TeamMembership)
class TeamMembershipAdmin(admin.ModelAdmin):
    """
    A separate admin view for managing memberships directly.
    """
    list_display = ('team', 'user', 'role', 'date_joined')
    list_filter = ('team', 'role')
    search_fields = ('team__name', 'user__username')