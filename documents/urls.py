# documents/urls.py
from django.urls import path
from .views import (
    DocumentUploadView, DocumentListView, DocumentVerifyView, 
    CertificateDownloadView, DocumentSignView, DocumentDetailView
)
from .views import DocumentVerifyByHashView 

urlpatterns = [
    # GET (list with search)
    path('', DocumentListView.as_view(), name='document-list'),
    
    # POST to upload a new document
    path('upload/', DocumentUploadView.as_view(), name='document-upload'),
    
    # POST to the top-level verify endpoint
    path('verify/', DocumentVerifyView.as_view(), name='document-verify'),
    
    # Routes for specific documents, identified by their primary key (pk)
    path('<int:pk>/', DocumentDetailView.as_view(), name='document-detail'),
    path('<int:pk>/sign/', DocumentSignView.as_view(), name='document-sign'),
    path('<int:pk>/certificate/', CertificateDownloadView.as_view(), name='document-certificate-download'),
    path('verify_by_hash/<str:file_hash>/', DocumentVerifyByHashView.as_view(), name='document-verify-by-hash'),

]