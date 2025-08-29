# teams/urls.py

from django.urls import path
from .views import TeamListCreateView, TeamInviteView, TeamMemberDetailView

urlpatterns = [
    # GET (list) and POST (create) a team
    path('', TeamListCreateView.as_view(), name='team-list-create'),
    
    # POST to invite a member
    path('invite/', TeamInviteView.as_view(), name='team-invite'),
    
    # PATCH (update role) and DELETE (remove) a member
    path('members/<int:user_id>/', TeamMemberDetailView.as_view(), name='team-member-detail'),
]