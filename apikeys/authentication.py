# apikeys/authentication.py

from rest_framework import authentication, exceptions
from .models import APIKey
from teams.models import Team

class APIKeyAuthentication(authentication.BaseAuthentication):
    """
    Custom authentication class for API Key based authentication.
    Header should be in the format: 'Authorization: ApiKey ec_xxxxxxxx_xxxxxxxxxxxx'
    """
    def authenticate(self, request):
        auth_header = authentication.get_authorization_header(request).decode('utf-8')
        if not auth_header or not auth_header.startswith('ApiKey '):
            return None

        try:
            _, key = auth_header.split()
        except ValueError:
            return None

        return self.authenticate_credentials(key)

    # apikeys/authentication.py

    def authenticate_credentials(self, key):
    # The key from the header is in the format 'ec_xxxxxxxx_yyyyyyyyyyyy'
        try:
            # Split the key into three parts based on the underscore
            key_parts = key.split('_')
            if len(key_parts) < 3:
                # If there aren't at least 3 parts (ec, random, secret), the format is wrong
                raise ValueError()

            # --- THIS IS THE FIX ---
            # The prefix is the first two parts joined back together
            prefix = f"{key_parts[0]}_{key_parts[1]}" # This will correctly reconstruct 'ec_xxxxxxxx'
            
        except ValueError:
            raise exceptions.AuthenticationFailed('Invalid API Key format.')

        print(f"--> Searching for API Key with prefix: '{prefix}'") # Keep this for one last test

        try:
            api_key = APIKey.objects.get(prefix=prefix)
        except APIKey.DoesNotExist:
            raise exceptions.AuthenticationFailed('API Key not found.')

        if not api_key.is_valid(key):
            raise exceptions.AuthenticationFailed('Invalid API Key.')
        
        print(f"--> API Key found for team: {api_key.team.name}")
        return (api_key.team.owner, api_key.team)

    def authenticate_header(self, request):
        return 'ApiKey'