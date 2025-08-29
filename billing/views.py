# billing/views.py

import stripe
from rest_framework import status
from django.conf import settings
from django.http import HttpResponse
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from rest_framework.permissions import AllowAny # Allow public access
from users.models import CustomUser

stripe.api_key = settings.STRIPE_SECRET_KEY

class CreateCheckoutSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        user = request.user

        # 1. Find or Create a Stripe Customer for the Django User
        if user.stripe_customer_id:
            customer_id = user.stripe_customer_id
        else:
            # Create a new customer in Stripe
            customer = stripe.Customer.create(
                email=user.email,
                name=user.username,
            )
            customer_id = customer.id
            # Save the new customer ID to our user model
            user.stripe_customer_id = customer_id
            user.save()

        # 2. Create the Stripe Checkout Session
        try:
            checkout_session = stripe.checkout.Session.create(
                customer=customer_id,
                payment_method_types=['card'],
                line_items=[
                    {
                        'price': settings.STRIPE_PRICE_ID, # The Price ID from our .env file
                        'quantity': 1,
                    },
                ],
                mode='subscription',
                # These are the URLs Stripe will redirect to on success or cancellation
                 # Stripe will automatically replace this with the real session ID.
                success_url='http://localhost:5173/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}',
                cancel_url='http://localhost:5173/dashboard?payment=cancelled',
            

            )
            # Return the ID of the session to the frontend
            return Response({'id': checkout_session.id})
        except Exception as e:
            return Response({'error': str(e)}, status=500)
        


class StripeWebhookView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
        endpoint_secret = settings.STRIPE_WEBHOOK_SECRET

        try:
            event = stripe.Webhook.construct_event(payload, sig_header, endpoint_secret)
        except (ValueError, stripe.error.SignatureVerificationError):
            return HttpResponse(status=400)

        # --- Handle the checkout.session.completed event ---
        if event['type'] == 'checkout.session.completed':
            session = event['data']['object']
            
            # --- ADD THIS FOR DEBUGGING ---
            # This will show you exactly what Stripe is sending in your Django terminal.
            print("--- Stripe Session Object ---")
            print(session)
            print("-----------------------------")

            # --- MORE ROBUST LOGIC ---
            customer_id = session.get('customer')
            subscription_id = session.get('subscription')
            client_reference_id = session.get('client_reference_id') # We'll add this later, good to know it exists

            # Check if we have the necessary IDs
            if not customer_id or not subscription_id:
                print("ERROR: Webhook session is missing customer_id or subscription_id.")
                return HttpResponse(status=400) # Bad request, missing data

            try:
                # Find the user in our database
                user = CustomUser.objects.get(stripe_customer_id=customer_id)
                
                # Update the user's subscription fields
                user.subscription = 'PRO'
                user.stripe_subscription_id = subscription_id
                # It's also good practice to ensure the customer ID is saved here too, just in case.
                user.stripe_customer_id = customer_id
                user.save()
                
                print(f"SUCCESS: User {user.username} (ID: {user.id}) has been updated to the Pro Plan.")
                print(f"  - Stripe Customer ID: {user.stripe_customer_id}")
                print(f"  - Stripe Subscription ID: {user.stripe_subscription_id}")

            except CustomUser.DoesNotExist:
                print(f"ERROR: Webhook received for non-existent user with customer_id {customer_id}")
                return HttpResponse(status=404)
        
        else:
            print(f"Unhandled event type {event['type']}")

        return HttpResponse(status=200)
    
class CheckSubscriptionStatusView(APIView):
    """
    Endpoint for the frontend to poll after a successful payment redirect.
    It checks if the user's subscription has been updated by the webhook.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        
        if user.subscription == 'PRO':
            # The webhook has successfully updated the user's plan
            return Response({"status": "complete"}, status=status.HTTP_200_OK)
        else:
            # The webhook has not processed yet
            return Response({"status": "pending"}, status=status.HTTP_202_ACCEPTED)