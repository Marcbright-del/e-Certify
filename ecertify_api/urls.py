"""
URL configuration for ecertify_api project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
# ecertify_api/urls.py

from django.contrib import admin
from django.urls import path, include 

# Import the views provided by the simple-jwt library
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    path('admin/', admin.site.urls),
    # This line includes all URLs from our 'users' app under the 'api/' prefix.
    # So, our registration URL will be 'api/register/'.
    path('api/users/', include('users.urls')),

    # URL for logging in and getting tokens
    # When a user POSTs their username and password here, they get tokens back.
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),

    # URL for refreshing an access token
    # A user can POST their refresh token here to get a new access token.
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    path('api/documents/', include('documents.urls')),

    path('api/billing/', include('billing.urls')),

    path('api/teams/', include('teams.urls')),

    path('api/keys/', include('apikeys.urls')),

    path('api/audit/', include('auditing.urls')),

    
]