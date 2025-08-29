# apikeys/views.py

from rest_framework import views, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import APIKey
from .serializers import APIKeySerializer
from teams.models import Team # Import the Team model

class APIKeyView(views.APIView):
    """
    View to retrieve or regenerate an API key for a user's team.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        """
        Retrieves the prefix of the existing key for the team the user owns.
        """
        user = request.user
        
        # --- THIS IS THE FIX ---
        # Find the team owned by this user.
        try:
            team = Team.objects.get(owner=user)
        except Team.DoesNotExist:
            return Response({"error": "You do not own a team."}, status=status.HTTP_403_FORBIDDEN)

        try:
            api_key = team.api_key
            return Response({"prefix": api_key.prefix})
        except APIKey.DoesNotExist:
            return Response({"error": "No API key found for this team."}, status=status.HTTP_404_NOT_FOUND)

    def post(self, request, *args, **kwargs):
        """
        Regenerates a new API key for the team the user owns.
        """
        user = request.user

        # --- THIS IS THE FIX ---
        # Find the team owned by this user.
        try:
            team = Team.objects.get(owner=user)
        except Team.DoesNotExist:
            return Response({"error": "You do not own a team."}, status=status.HTTP_403_FORBIDDEN)
        
        # Delete the old key if it exists
        APIKey.objects.filter(team=team).delete()
        
        # Create a new key
        _, plain_key = APIKey.create_key(team=team)
        
        # Return the new key to the user ONCE.
        serializer = APIKeySerializer({"api_key": plain_key})
        return Response(serializer.data, status=status.HTTP_201_CREATED)