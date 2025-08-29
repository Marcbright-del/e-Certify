from rest_framework import status
from rest_framework.response import Response
from rest_framework.decorators import api_view
from rest_framework.views import APIView
from .serializers import UserSerializer, UserProfileSerializer
from rest_framework.permissions import IsAuthenticated

# 1. Import the logging helper and the ActionTypes enum
from auditing.log_helpers import log_activity
from auditing.models import ActivityLog

@api_view(['POST',]) # This decorator specifies that this view only accepts POST requests.
def registration_view(request):
    """
    API view for user registration.
    """
    if request.method == 'POST':
        # Pass the incoming request data to our serializer.
        serializer = UserSerializer(data=request.data)
        data = {} # This dictionary will hold our response data.

        # The 'is_valid()' method checks the data against our serializer's rules.
        if serializer.is_valid():
            # If the data is valid, we save the new user.
            user = serializer.save()

             # 2. Call the helper function
            log_activity(
                actor=user, 
                action_type=ActivityLog.ActionTypes.USER_REGISTERED,
                details={"ip_address": request.META.get('REMOTE_ADDR')}
            )


            # We build a success response.
            data['response'] = "Successfully registered a new user."
            data['email'] = user.email
            data['username'] = user.username
            return Response(data, status=status.HTTP_201_CREATED)
        else:
            # If the data is invalid, the serializer will have an 'errors' dictionary.
            # We return these errors in the response.
            data = serializer.errors
            return Response(data, status=status.HTTP_400_BAD_REQUEST)
        
class UserProfileView(APIView):
    """
    API view for fetching the authenticated user's profile.
    """
    # This is the key part! This line ensures that only authenticated users
    # who provide a valid token can access this view.
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        """
        Handles GET requests to return the user's profile.
        """
        # The 'request.user' object is automatically populated with the user's
        # details by the JWTAuthentication class when a valid token is provided.
        user = request.user
        
        # We use our new serializer to format the user data for the response.
        serializer = UserProfileSerializer(user)
        
        return Response(serializer.data, status=status.HTTP_200_OK)