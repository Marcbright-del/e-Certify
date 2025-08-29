# billing/urls.py
from django.urls import path
from .views import CreateCheckoutSessionView, StripeWebhookView
from .views import CheckSubscriptionStatusView 
urlpatterns = [
    path('create-checkout-session/', CreateCheckoutSessionView.as_view(), name='create-checkout-session'),
    path('webhook/', StripeWebhookView.as_view(), name='stripe-webhook'),
    path('check-subscription-status/', CheckSubscriptionStatusView.as_view(), name='check-subscription-status')
]