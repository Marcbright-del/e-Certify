# teams/serializers.py

from rest_framework import serializers
from .models import Team, TeamMembership
from users.models import CustomUser # Import the CustomUser model directly

# --- A simple serializer just for displaying user info ---
class MemberUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email']

# --- A serializer to represent the membership link, including the role ---
class TeamMembershipSerializer(serializers.ModelSerializer):
    # Nest the user details inside the membership info
    user = MemberUserSerializer(read_only=True)

    class Meta:
        model = TeamMembership
        fields = ['user', 'role', 'date_joined']

# --- The main, corrected Team Serializer ---
class TeamSerializer(serializers.ModelSerializer):
    owner = MemberUserSerializer(read_only=True)
    
    # --- THIS IS THE FIX ---
    # We define a custom field that will get its data from a method we write.
    members = serializers.SerializerMethodField()

    class Meta:
        model = Team
        fields = ['id', 'name', 'owner', 'members', 'created_at']
        read_only_fields = ['id', 'owner', 'created_at'] # 'members' is now handled by our method

    def get_members(self, obj):
        """
        This method is called by the 'members' SerializerMethodField.
        'obj' is the Team instance being serialized.
        """
        # 1. Get all the membership records for this specific team.
        memberships = TeamMembership.objects.filter(team=obj).select_related('user')
        
        # 2. Use our TeamMembershipSerializer to format them correctly.
        return TeamMembershipSerializer(memberships, many=True).data

# --- The invite serializer remains the same ---
class TeamInviteSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)

# --- The update serializer remains the same ---
class TeamMemberUpdateSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(choices=TeamMembership.Roles.choices)
    class Meta:
        model = TeamMembership
        fields = ['role']