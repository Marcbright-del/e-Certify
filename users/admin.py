# users/admin.py

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser

class CustomUserAdmin(UserAdmin):
    """
    This class customizes the admin interface for our CustomUser model.
    It inherits from UserAdmin to get all the default user management features.
    """
    model = CustomUser

    search_fields = ('username', 'email')
    # Add our custom fields ('role', 'subscription') to the display list in the admin.
    list_display = ['username', 'email', 'role', 'subscription', 'is_staff']
    
    # Add our custom fields to the user editing form in the admin.
    # We add a new section for 'Custom Fields'.
    fieldsets = UserAdmin.fieldsets + (
        ('Custom Fields', {'fields': ('role', 'subscription', 'public_key', 'private_key',  'stripe_customer_id', 'stripe_subscription_id')}),
    )
    # Add our custom fields to the user creation form in the admin.
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('Custom Fields', {'fields': ('role', 'subscription')}),
    )

# This is the crucial line that tells the admin site to manage the CustomUser model
# using the customizations defined in CustomUserAdmin.
admin.site.register(CustomUser, CustomUserAdmin)