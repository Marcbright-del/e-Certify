# documents/tasks.py

from celery import shared_task
from .models import Document
from .analysis import analyze_pdf_metadata
import os

@shared_task
def perform_fraud_analysis(document_id):
    """
    A background task to perform fraud analysis on a newly uploaded document.
    """
    doc = None # Define doc outside the try block for the finally clause
    try:
        doc = Document.objects.get(id=document_id)
        
        if not doc.temp_file_path or not os.path.exists(doc.temp_file_path):
            print(f"ERROR: No temp file found for document ID {document_id}")
            return

        # --- THIS IS THE FIX ---
        # 1. Check the file extension.
        file_extension = os.path.splitext(doc.temp_file_path)[1].lower()

        # 2. Only run the analysis if it's a PDF.
        if file_extension == '.pdf':
            analysis_result = analyze_pdf_metadata(doc.temp_file_path)
            doc.fraud_analysis = analysis_result
            print(f"PDF analysis complete for doc ID {document_id}. Score: {analysis_result['score']}")
        else:
            # 3. For non-PDF files, set a default "not applicable" result.
            doc.fraud_analysis = {
                "score": 0,
                "flags": [f"Analysis is not applicable for this file type ({file_extension})."]
            }
            print(f"Skipping analysis for non-PDF doc ID {document_id}.")
        
        doc.save()

    finally:
        # 4. The cleanup logic remains the same.
        if doc and doc.temp_file_path and os.path.exists(doc.temp_file_path):
            os.remove(doc.temp_file_path)
            doc.temp_file_path = None
            doc.save(update_fields=['temp_file_path'])
            print(f"Temporary file deleted for document ID {document_id}")