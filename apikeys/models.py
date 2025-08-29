# apikeys/models.py

import secrets
from django.db import models
from django.contrib.auth.hashers import make_password, check_password

class APIKey(models.Model):
    """
    Represents an API key associated with a Team.
    """
    team = models.OneToOneField(
        'teams.Team',
        on_delete=models.CASCADE,
        related_name="api_key"
    )
    prefix = models.CharField(max_length=12, unique=True, editable=False)
    hashed_key = models.CharField(max_length=128, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"API Key for {self.team.name}"

    @classmethod
    def create_key(cls, team):
        """
        Generates and saves a new API key for a given team.
        Returns the instance and the plain text key.
        """
        # Generate a simple, unique prefix (e.g., ec_a1b2c3d4)
        prefix = f"ec_{secrets.token_hex(4)}"
        # Generate the long, secret part of the key
        secret_key = secrets.token_urlsafe(32)
        
        # The full key is what we show to the user once
        full_key = f"{prefix}_{secret_key}"
        
        # Hash the full key for secure storage
        hashed_key = make_password(full_key)
        
        # Create and save the new APIKey instance
        api_key_instance = cls.objects.create(
            team=team,
            prefix=prefix,
            hashed_key=hashed_key
        )
        return api_key_instance, full_key

    def is_valid(self, provided_key):
        """
        Checks if a provided plain text key matches the stored hashed key.
        """
        return check_password(provided_key, self.hashed_key)