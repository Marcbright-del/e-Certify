from rest_framework import generics, status, views
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Team, TeamMembership
from .serializers import TeamSerializer, TeamInviteSerializer, TeamMemberUpdateSerializer
from users.models import CustomUser
import secrets

# View 1: List user's teams or Create a new team
class TeamListCreateView(generics.GenericAPIView):
    """
    API view for Listing the user's teams or Creating a new team.
    Handles GET for listing and POST for creation.
    """
    serializer_class = TeamSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """
        Returns all teams the current user is a member of by explicitly
        querying the TeamMembership model. This is the most robust method.
        """
        user = self.request.user
        # Find all Team IDs where a membership record exists for the current user.
        team_ids = TeamMembership.objects.filter(user=user).values_list('team_id', flat=True)
        # Return all Team objects that match those IDs.
        return Team.objects.filter(id__in=team_ids)

    def get(self, request, *args, **kwargs):
        """
        Handles GET requests to list the teams the user is a member of.
        """
        queryset = self.get_queryset()
        # The serializer needs to handle a list of teams (a queryset)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def post(self, request, *args, **kwargs):
        """
        Handles POST requests to create a new team.
        """
        user = request.user
        if user.subscription != 'PRO':
            return Response({"error": "Only Pro subscribers can create a team."}, status=status.HTTP_403_FORBIDDEN)
        
        if Team.objects.filter(owner=user).exists():
            return Response({"error": "You already own a team."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        team = serializer.save(owner=user)
        
        # This creates the membership record, making the user a member.
        TeamMembership.objects.create(
            team=team,
            user=user,
            role=TeamMembership.Roles.OWNER
        )
        
        # Add logic for logging and API key generation here if needed
        # For example:
        # log_activity(actor=user, action_type=ActivityLog.ActionTypes.TEAM_CREATED, details={"team_name": team.name})
        # APIKey.create_key(team=team)
        
        # We must return the single object here, not a list, for consistency with DRF's CreateAPIView.
        response_serializer = TeamSerializer(team)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


# View 2: Invite a member to a team
class TeamInviteView(views.APIView):
    """
    API view for a team owner to invite a new member to their team.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = TeamInviteSerializer

    def post(self, request, *args, **kwargs):
        owner = request.user
        try:
            team = Team.objects.get(owner=owner)
        except Team.DoesNotExist:
            return Response({"error": "You do not own a team."}, status=status.HTTP_403_FORBIDDEN)
        
        serializer = self.serializer_class(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        invited_email = serializer.validated_data['email']

        try:
            invited_user = CustomUser.objects.get(email=invited_email)
            if TeamMembership.objects.filter(team=team, user=invited_user).exists():
                return Response({"error": "This user is already a member of your team."}, status=status.HTTP_400_BAD_REQUEST)
        except CustomUser.DoesNotExist:
            temp_password = secrets.token_urlsafe(12)
            username = invited_email.split('@')[0]
            if CustomUser.objects.filter(username=username).exists():
                username = f"{username}_{secrets.token_hex(2)}"
            invited_user = CustomUser.objects.create_user(username=username, email=invited_email, password=temp_password)
            print(f"Created new user {username} with temporary password: {temp_password}")

        TeamMembership.objects.create(team=team, user=invited_user, role=TeamMembership.Roles.MEMBER)
        response_serializer = TeamSerializer(team)
        return Response(response_serializer.data, status=status.HTTP_200_OK)


# View 3: Manage a specific team member (Update role or Remove)
class TeamMemberDetailView(views.APIView):
    """
    API view for a team owner to manage a specific team member.
    Handles PATCH for updating a role and DELETE for removing a member.
    """
    permission_classes = [IsAuthenticated]

    def get_object(self, owner, user_id):
        """Helper method to get the membership object and perform permission checks."""
        try:
            team = Team.objects.get(owner=owner)
            return TeamMembership.objects.get(team=team, user__id=user_id)
        except (Team.DoesNotExist, TeamMembership.DoesNotExist):
            return None

    def patch(self, request, user_id, *args, **kwargs):
        """Handles updating a team member's role."""
        owner = request.user
        membership = self.get_object(owner, user_id)
        if not membership:
            return Response({"error": "Member not found in your team."}, status=status.HTTP_404_NOT_FOUND)
        if owner.id == user_id:
            return Response({"error": "You cannot change your own role."}, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = TeamMemberUpdateSerializer(instance=membership, data=request.data)
        if serializer.is_valid():
            if serializer.validated_data['role'] == TeamMembership.Roles.OWNER:
                return Response({"error": "The 'OWNER' role cannot be assigned."}, status=status.HTTP_400_BAD_REQUEST)
            serializer.save()
            team_serializer = TeamSerializer(membership.team)
            return Response(team_serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, user_id, *args, **kwargs):
        """Handles removing a team member."""
        owner = request.user
        membership = self.get_object(owner, user_id)
        if not membership:
            return Response({"error": "Member not found in your team."}, status=status.HTTP_404_NOT_FOUND)
        if owner.id == user_id:
            return Response({"error": "You cannot remove yourself from the team."}, status=status.HTTP_400_BAD_REQUEST)
        
        membership.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)