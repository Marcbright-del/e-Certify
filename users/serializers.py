# users/serializers.py

from rest_framework import serializers
from .models import CustomUser

from Crypto.PublicKey import RSA
from Crypto.Cipher import AES, PKCS1_OAEP
import base64


class UserSerializer(serializers.ModelSerializer):
    """
    Serializer for the CustomUser model.
    Handles converting User objects to and from JSON.
    """

    # We add an extra field for password confirmation during registration.
    # 'write_only=True' means this field is used for input but not shown in output.
    password2 = serializers.CharField(style={'input_type': 'password'}, write_only=True)

    class Meta:
        model = CustomUser
        # These are the fields that will be used for registration.
        fields = ['username', 'email', 'password', 'password2']
        extra_kwargs = {
            # Ensure the password is not readable in API responses.
            'password': {'write_only': True}
        }

    def save(self):
        """
        Overrides the default save method to handle password hashing and validation.
        """
        # We create a new user instance but don't save it to the DB yet.
        user = CustomUser(
            email=self.validated_data['email'],
            username=self.validated_data['username']
        )
        password = self.validated_data['password']
        password2 = self.validated_data['password2']

        # Check if the two passwords provided match.
        if password != password2:
            # If they don't, raise an error.
            raise serializers.ValidationError({'password': 'Passwords must match.'})
        
        # If they match, hash the password before saving.
        # This is CRITICAL for security. Never store plain text passwords.
        user.set_password(password)
        
         # --- Key Generation Logic ---
        # 1. Generate a new 2048-bit RSA key pair
        key = RSA.generate(2048)

        # 2. Get the private key and encrypt it using the user's password
        #    This is a simplification. A more robust solution would use a key derivation function like PBKDF2.


        private_key_pem = key.export_key('PEM').decode('utf-8')

        # 3. Get the public key
        public_key_pem = key.publickey().export_key('PEM').decode('utf-8')
        
        # 4. Assign the keys to the user object
        user.private_key = private_key_pem # For now, storing directly. We'll add encryption later if needed.
        user.public_key = public_key_pem


        user.save() # Now, save the user to the database.
        return user
    
class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for displaying a user's profile information.
    It's read-only and doesn't include sensitive data like the password.
    """
    class Meta:
        model = CustomUser
        # We specify the fields we WANT to show in the API response.
        # Notice the absence of 'password' and 'password2'.
        fields = ['id', 'username', 'email', 'role', 'subscription']