from django.urls import path
from .views import registration_view, UserProfileView

urlpatterns = [
    # This pattern maps the URL 'api/register/' to our registration_view.
    path('register/', registration_view, name='register'),

    path('profile/', UserProfileView.as_view(), name='user-profile'),
]