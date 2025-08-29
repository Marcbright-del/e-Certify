# documents/views.py

import hashlib
from rest_framework.permissions import AllowAny # Import AllowAny
from rest_framework import status, views
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework_simplejwt.authentication import JWTAuthentication

from .tasks import perform_fraud_analysis
from apikeys.authentication import APIKeyAuthentication
from rest_framework.authentication import SessionAuthentication # Also good to have for browsable API

from django.core.files.storage import default_storage
from django.core.files.base import ContentFile

from PIL import Image # Import the Image class from Pillow
from django.http import HttpResponse
from io import BytesIO
import qrcode
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from rest_framework import generics, filters

from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import Paragraph

from .models import Document
from rest_framework import generics # Import generics
from Crypto.PublicKey import RSA
from Crypto.Signature import pkcs1_15
from Crypto.Hash import SHA256
import base64
from teams.models import Team
from .serializers import DocumentSerializer, DocumentSignSerializer

from django.utils import timezone
from datetime import timedelta

from auditing.log_helpers import log_activity
from auditing.models import ActivityLog


class DocumentUploadView(views.APIView):
    """
    API view for uploading and processing a document.
    Can be authenticated via JWT (for users) or API Key (for teams).
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    # Set the authentication classes. DRF tries them in order.
    authentication_classes = [SessionAuthentication, JWTAuthentication, APIKeyAuthentication]

    def post(self, request, *args, **kwargs):
        uploaded_file = request.FILES.get('document')
        if not uploaded_file:
            return Response({"error": "No file was uploaded."}, status=status.HTTP_400_BAD_REQUEST)
        user = request.user

        if user.subscription == 'FREE':
            # 2. Calculate the start of the current month.
            now = timezone.now()
            start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            
            # 3. Count how many documents this user has uploaded this month.
            monthly_uploads_count = Document.objects.filter(
                user=user,
                created_at__gte=start_of_month
            ).count()
            
            # 4. Enforce the limit.
            if monthly_uploads_count >= 5:
                return Response(
                    {"error": "You have reached your monthly upload limit of 5 documents for the Free Tier. Please upgrade to a Pro plan to continue."},
                    status=status.HTTP_403_FORBIDDEN
                )

        # --- The rest of the view logic remains the same ---
        uploaded_file = request.FILES.get('document')
        document_title = request.data.get('title', None)
        if not uploaded_file:
            return Response({"error": "No file was uploaded."}, status=status.HTTP_400_BAD_REQUEST)

        # Hashing logic
        sha256_hash = hashlib.sha256()
        for chunk in uploaded_file.chunks():
            sha256_hash.update(chunk)
        file_hash = sha256_hash.hexdigest()

        # Check for duplicate hash
        if Document.objects.filter(file_hash=file_hash).exists():
            return Response({"error": "A document with this exact content already exists."}, status=status.HTTP_409_CONFLICT)
        
        # Determine the user and team based on authentication method
        user = request.user # This is always a valid user object
        team = None

        # request.auth is set to the team instance by our custom APIKeyAuthentication class
        if request.auth and isinstance(request.auth, Team):
            # This request was authenticated with an API key
            team = request.auth
        else:
            # This was a normal JWT-authenticated request from a logged-in user
            # team = user.team # This can be None if the user is not in a team
             team = user.teams.first()
        
        if Document.objects.filter(file_hash=file_hash).exists():
            return Response({"error": "A document with this exact content already exists."}, status=status.HTTP_409_CONFLICT)
          # "Rewind" the file's cursor back to the beginning before the next read.
        uploaded_file.seek(0)

        temp_path = default_storage.save(f"temp_uploads/{uploaded_file.name}", ContentFile(uploaded_file.read()))

        # Create the Document record
        document = Document.objects.create(
            user=user,
            team=team, # Correctly assign the team
            file_hash=file_hash,
            title=document_title,
            temp_file_path=temp_path,
            signature="placeholder_signature",
            status="PENDING"
        )

         # --- LOG ACTIVITY ---
        log_activity(
            actor=request.user,
            action_type=ActivityLog.ActionTypes.DOCUMENT_UPLOADED,
            target_document=document,
            details={"filename": uploaded_file.name}
        )
        perform_fraud_analysis.delay(document.id)
        
        serializer = DocumentSerializer(document)
        return Response(serializer.data, status=status.HTTP_201_CREATED)



# --- NEW SIGNING VIEW ---
class DocumentSignView(views.APIView):
    """
    API view for signing a document.
    """
    permission_classes = [IsAuthenticated]

    

    def post(self, request, pk, *args, **kwargs):

        
        # Validate that the user provided their password
        serializer = DocumentSignSerializer(data=request.data)
        if not serializer.is_valid():
            # print("--- SERIALIZER VALIDATION FAILED ---")
            # print("Errors:", serializer.errors)
            # print("------------------------------------")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        try:
            # Get the document and ensure it belongs to the current user
            document = Document.objects.get(pk=pk, user=request.user)
        except Document.DoesNotExist:
            return Response({"error": "Document not found."}, status=status.HTTP_404_NOT_FOUND)

        # Ensure the document is not already certified
        if document.status == 'CERTIFIED':
            return Response({"error": "This document is already certified."}, status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        password = serializer.validated_data['password']

        # Check if the provided password is correct for the user
        if not user.check_password(password):
            return Response({"error": "Invalid password."}, status=status.HTTP_401_UNAUTHORIZED)


        if not user.private_key:
            return Response({"error": "User account is missing a private key. Cannot sign documents."}, status=status.HTTP_400_BAD_REQUEST)
         
        try:
            # --- Signing Logic ---
            # 1. Load the user's private key from the database
            private_key = RSA.import_key(user.private_key)
            
            # 2. Get the document's hash to be signed
            doc_hash = SHA256.new(document.file_hash.encode('utf-8'))
            
            # 3. Create the signature
            signer = pkcs1_15.new(private_key)
            signature = signer.sign(doc_hash)
            
            # 4. Encode the signature in Base64 for easy storage and transmission
            signature_b64 = base64.b64encode(signature).decode('utf-8')

            # 5. Save the signature and update the document's status
            document.signature = signature_b64
            document.status = 'CERTIFIED'
            document.save()

            log_activity(
            actor=request.user,
            action_type=ActivityLog.ActionTypes.DOCUMENT_SIGNED,
            target_document=document
        )

            # Return the updated document data
            response_serializer = DocumentSerializer(document)
            return Response(response_serializer.data, status=status.HTTP_200_OK)

        except Exception as e:
            print(f"Error during signing: {e}")
            return Response({"error": "An error occurred during the signing process."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        

class DocumentListView(generics.ListAPIView):
    """
    API view to list all documents for the authenticated user.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = DocumentSerializer

    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'file_hash']

    def get_queryset(self):
        """
        This view should return a list of all the documents
        for the currently authenticated user.
        """
        return Document.objects.filter(user=self.request.user).order_by('-created_at')
    

class DocumentVerifyView(views.APIView):
    """
    Public API view for verifying a document.
    No authentication is required.
    """
     # Explicitly tell DRF not to run any authentication checks on this view.
    authentication_classes = [] 
    # Explicitly allow any user (authenticated or anonymous) to access this view.
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, *args, **kwargs):
        uploaded_file = request.FILES.get('document')
        if not uploaded_file:
            return Response({"status": "error", "message": "No file provided."}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Calculate the hash of the uploaded file
        sha256_hash = hashlib.sha256()
        for chunk in uploaded_file.chunks():
            sha256_hash.update(chunk)
        file_hash = sha256_hash.hexdigest()

        # 2. Find the document in the database by its hash
        try:
            document = Document.objects.get(file_hash=file_hash)
        except Document.DoesNotExist:
            log_activity(
                actor=request.user if request.user.is_authenticated else None,
                action_type=ActivityLog.ActionTypes.DOCUMENT_VERIFIED_FAIL,
                details={"reason": "Document not found", "file_hash": file_hash}
            )
            return Response({
                "status": "forged",
                "message": "This document is not found in our system and cannot be verified."
            }, status=status.HTTP_404_NOT_FOUND)

        # 3. Check if the document has been certified
        if document.status != 'CERTIFIED':
            return Response({
                "status": "pending",
                "message": "This document exists in our system but has not been certified yet.",
                "issuer": document.user.username,
                "uploaded_at": document.created_at,
            }, status=status.HTTP_200_OK)

        try:
            # 4. Perform cryptographic verification
            public_key = RSA.import_key(document.user.public_key)
            doc_hash_to_verify = SHA256.new(document.file_hash.encode('utf-8'))
            signature = base64.b64decode(document.signature)
            
            # The core verification step
            pkcs1_15.new(public_key).verify(doc_hash_to_verify, signature)

            log_activity(
                actor=request.user if request.user.is_authenticated else None,
                action_type=ActivityLog.ActionTypes.DOCUMENT_VERIFIED_SUCCESS,
                target_document=document
            )
            
            # If verify() runs without raising an exception, the signature is valid.
            return Response({
                "status": "verified",
                "message": "This document is authentic and has been successfully verified.",
                "issuer": document.user.username,
                "certified_at": document.updated_at, # 'updated_at' reflects the signing time
                "file_hash": document.file_hash,
            }, status=status.HTTP_200_OK)

        except (ValueError, TypeError):
             # --- LOG FAILED VERIFICATION ---
            log_activity(
                actor=request.user if request.user.is_authenticated else None,
                action_type=ActivityLog.ActionTypes.DOCUMENT_VERIFIED_FAIL,
                target_document=document,
                details={"reason": "Invalid signature"}
            )
            # This exception is raised by verify() if the signature is invalid
            return Response({
                "status": "forged",
                "message": "This document exists in our system, but the signature is invalid. It may have been tampered with."
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            print(f"Verification Error: {e}")
            return Response({"status": "error", "message": "A server error occurred during verification."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        

class CertificateDownloadView(views.APIView):
    """
    API view to generate a beautifully designed, modern PDF certificate using only code.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, pk, *args, **kwargs):
        try:
            document = Document.objects.get(pk=pk, user=request.user, status='CERTIFIED')
        except Document.DoesNotExist:
            return Response({"error": "Certified document not found."}, status=status.HTTP_404_NOT_FOUND)

        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter

        # --- Define Colors ---
        color_dark_blue = colors.HexColor("#1E3A8A") # A deep blue
        color_light_blue = colors.HexColor("#BFDBFE") # A light, airy blue
        color_text = colors.HexColor("#1F2937")     # A dark gray for text
        color_gray = colors.HexColor("#6B7280")     # A lighter gray for subtext
        
        # --- Draw Background Gradient ---
        # Reportlab doesn't have a simple gradient, so we create a subtle background shape
        p.setFillColor(color_light_blue, alpha=0.2)
        p.rect(0, 0, width, height, stroke=0, fill=1)

        # --- Draw Header ---
        p.setFillColor(color_dark_blue)
        p.rect(0, height - 1 * inch, width, 1 * inch, stroke=0, fill=1)
        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 28)
        p.drawCentredString(width / 2.0, height - 0.65 * inch, "Certificate of Authenticity")

        # --- Draw Custom "Verified" Seal Icon ---
        seal_x = 1.25 * inch
        seal_y = height - 2.5 * inch
        p.setFillColor(color_dark_blue)
        p.circle(seal_x, seal_y, 0.5 * inch, stroke=1, fill=1) # Outer circle
        p.setFillColor(colors.white)
        p.setLineWidth(3)
        # Draw a checkmark
        p.setStrokeColor(colors.white)
        path = p.beginPath()
        path.moveTo(seal_x - 0.2 * inch, seal_y)
        path.lineTo(seal_x - 0.05 * inch, seal_y - 0.15 * inch)
        path.lineTo(seal_x + 0.2 * inch, seal_y + 0.1 * inch)
        p.drawPath(path, stroke=1, fill=0)

        # --- Draw Title Next to Seal ---
        p.setFillColor(color_dark_blue)
        p.setFont("Helvetica-Bold", 20)
        p.drawString(seal_x + 0.7 * inch, height - 2.3 * inch, "Document Verified")
        p.setFont("Helvetica", 11)
        p.setFillColor(color_gray)
        p.drawString(seal_x + 0.7 * inch, height - 2.55 * inch, "This document's authenticity has been confirmed by e-Certify.")


        # --- Draw Content Section with a Dividing Line ---
        p.setStrokeColor(color_light_blue)
        p.setLineWidth(1)
        p.line(1 * inch, height - 3.2 * inch, width - 1 * inch, height - 3.2 * inch)
        
        content_y = height - 3.8 * inch
        line_height = 0.5 * inch
        
        p.setFont("Helvetica", 10)
        p.setFillColor(color_gray)
        
        p.drawString(1.5 * inch, content_y, "Document Title")
        p.drawString(1.5 * inch, content_y - line_height, "Certified By (Issuer)")
        p.drawString(1.5 * inch, content_y - (2 * line_height), "Date of Certification")
        p.drawString(1.5 * inch, content_y - (3 * line_height), "Unique Digital Fingerprint (SHA-256)")

        p.setFont("Helvetica-Bold", 12)
        p.setFillColor(color_text)

        p.drawString(3.5 * inch, content_y, document.title or "Untitled Document")
        p.drawString(3.5 * inch, content_y - line_height, f"{document.user.username}")
        p.drawString(3.5 * inch, content_y - (2 * line_height), document.updated_at.strftime("%B %d, %Y, %H:%M UTC"))
        
        # Use a Paragraph for the long hash to allow wrapping
        styles = getSampleStyleSheet()
        style_hash = ParagraphStyle(name='Hash', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9, textColor=color_text)
        para = Paragraph(document.file_hash, style=style_hash)
        para.wrapOn(p, width - 4.5 * inch, 1 * inch)
        para.drawOn(p, 3.5 * inch, content_y - (3 * line_height) - 0.05 * inch)


        # --- Draw QR Code Section ---
        verification_url = f"http://localhost:5173/verify?hash={document.file_hash}"
        qr_img = qrcode.make(verification_url)
        qr_buffer = BytesIO()
        qr_img.save(qr_buffer, format="PNG")
        qr_buffer.seek(0)
        
        from PIL import Image
        pil_img = Image.open(qr_buffer)
        
        p.drawInlineImage(pil_img, x=width - 2.5 * inch, y=1 * inch, width=1.2*inch, height=1.2*inch, preserveAspectRatio=True)
        p.setFont("Helvetica", 9)
        p.setFillColor(color_gray)
        p.drawCentredString(width - 1.9 * inch, 0.85 * inch, "Scan to Verify")

        # Finalize the PDF
        p.showPage()
        p.save()

        pdf = buffer.getvalue()
        buffer.close()
        response = HttpResponse(pdf, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="e-certify-certificate-{document.id}.pdf"'
        return response
    
# --- Add this new view at the bottom of documents/views.py ---

class DocumentDetailView(generics.RetrieveUpdateAPIView):
    """
    API view to retrieve or update a single document instance.
    Users can only access and modify documents they own.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = DocumentSerializer
    
    def get_queryset(self):
        """
        Ensures users can only see their own documents.
        """
        return Document.objects.filter(user=self.request.user)
    

class DocumentVerifyByHashView(views.APIView):
    """
    Public API view for verifying a document using its hash from a URL.
    This is used by the QR code.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request, file_hash, *args, **kwargs):
        try:
            document = Document.objects.get(file_hash=file_hash)
        except Document.DoesNotExist:
            return Response({
                "status": "forged",
                "message": "This document is not found in our system and cannot be verified."
            }, status=status.HTTP_404_NOT_FOUND)

        if document.status != 'CERTIFIED':
            return Response({
                "status": "pending",
                "message": "This document exists in our system but has not been certified yet.",
                "issuer": document.user.username,
                "uploaded_at": document.created_at,
            }, status=status.HTTP_200_OK)

        try:
            public_key = RSA.import_key(document.user.public_key)
            doc_hash_to_verify = SHA256.new(document.file_hash.encode('utf-8'))
            signature = base64.b64decode(document.signature)
            
            # The core verification step
            pkcs1_15.new(public_key).verify(doc_hash_to_verify, signature)
            
            return Response({
                "status": "verified",
                "message": "This document is authentic and has been successfully verified.",
                "issuer": document.user.username,
                "certified_at": document.updated_at,
                "file_hash": document.file_hash,
            }, status=status.HTTP_200_OK)

        except (ValueError, TypeError, KeyError): # Added KeyError for more robust error handling
            # Signature is invalid
            return Response({
                "status": "forged",
                "message": "This document exists, but the signature is invalid. It may have been tampered with."
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            print(f"Unexpected Verification Error: {e}")
            return Response({"status": "error", "message": "A server error occurred during verification."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)