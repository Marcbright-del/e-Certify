# apikeys/urls.py
from django.urls import path
from .views import APIKeyView

urlpatterns = [
    path('', APIKeyView.as_view(), name='api-key'),
]