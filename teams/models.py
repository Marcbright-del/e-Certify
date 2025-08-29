# teams/models.py

from django.db import models
from django.conf import settings

class Team(models.Model):
    """
    Represents a team or organization within the platform.
    """
    name = models.CharField(max_length=100)
    
    # Each team has one owner. If the owner's account is deleted,
    # the team and all its related data will also be deleted (CASCADE).
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="owned_teams",
        on_delete=models.CASCADE
    )
    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        through='TeamMembership', # The intermediate model
        related_name='teams'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
    

class TeamMembership(models.Model):
    class Roles(models.TextChoices):
        OWNER = 'OWNER', 'Owner'
        ADMIN = 'ADMIN', 'Admin'
        MEMBER = 'MEMBER', 'Member'

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    team = models.ForeignKey(Team, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=Roles.choices, default=Roles.MEMBER)
    
    date_joined = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Ensure a user can only be a member of a team once
        unique_together = ('user', 'team')

    def __str__(self):
        return f"{self.user.username} - {self.team.name} ({self.role})"