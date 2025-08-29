from django.db import models

# Create your models here.
# users/models.py

from django.db import models
from django.contrib.auth.models import AbstractUser

# We are defining the choices for user roles and subscription plans here.
# This makes the code cleaner and easier to update.
class UserRole(models.TextChoices):
    GUEST = 'GUEST', 'Guest'
    REGISTERED = 'REGISTERED', 'Registered'
    BUSINESS = 'BUSINESS', 'Business'
    GOVERNMENT = 'GOVERNMENT', 'Government'
    ADMIN = 'ADMIN', 'Admin'

class SubscriptionPlan(models.TextChoices):
    FREE = 'FREE', 'Free'
    PRO = 'PRO', 'Pro'
    ENTERPRISE = 'ENTERPRISE', 'Enterprise'
    GOVERNMENT = 'GOVERNMENT', 'Government Custom'

class CustomUser(AbstractUser):
    """
    Our custom user model.
    We inherit from Django's AbstractUser to get all the default fields 
    like username, email, password, etc., and then we add our own.
    """
    # The 'role' field defines what type of user this is.
    # We set a default value of 'GUEST'.
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.REGISTERED
    )

    # The 'subscription' field will store the user's current plan.
    subscription = models.CharField(
        max_length=20,
        choices=SubscriptionPlan.choices,
        default=SubscriptionPlan.FREE
    )

     # The public key can be stored in plain text.
    public_key = models.TextField(blank=True, null=True)
    # The private key will be stored encrypted. It should never be stored in plain text.
    private_key = models.TextField(blank=True, null=True)

     # --- NEW STRIPE FIELDS ---
    stripe_customer_id = models.CharField(max_length=100, blank=True, null=True)
    stripe_subscription_id = models.CharField(max_length=100, blank=True, null=True)


    # team = models.ForeignKey(
    #     'teams.Team',
    #     related_name="members",
    #     on_delete=models.SET_NULL,
    #     null=True,
    #     blank=True
    # )

    def __str__(self):
        # This is a helpful representation of the user object,
        # useful in the Django admin panel.
        return self.username