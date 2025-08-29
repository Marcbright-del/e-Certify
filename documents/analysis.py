import fitz  # PyMuPDF
from datetime import datetime

def analyze_pdf_metadata(file_path):
    """
    Performs a heuristic analysis on a PDF's metadata to detect signs of tampering.
    Returns a dictionary with a suspicion score and a list of flags.
    """
    flags = []
    suspicion_score = 0
    
    try:
        doc = fitz.open(file_path)
        metadata = doc.metadata

        # --- Analysis Checks ---

        # Check 1: Inconsistent Creator/Producer tools
        creator = metadata.get('creator', '').lower()
        producer = metadata.get('producer', '').lower()
        if 'photoshop' in creator or 'photoshop' in producer or 'illustrator' in creator:
            flags.append("Document processed with image editing software (e.g., Photoshop), which can be used for tampering.")
            suspicion_score += 40

        # Check 2: Modification Date vs. Creation Date
        creation_date_str = metadata.get('creationDate', '')
        mod_date_str = metadata.get('modDate', '')
        
        if creation_date_str and mod_date_str and mod_date_str > creation_date_str:
            flags.append("The document has been modified since its original creation date.")
            suspicion_score += 25

        # Check 3: Number of revisions (more than a few can be suspicious)
        if doc.is_repaired:
            flags.append("PDF structure was repaired, which can sometimes indicate corruption or tampering.")
            suspicion_score += 15

        # Check 4: Title Mismatch (a simple example)
        # In a real app, you might compare metadata title with the visible title on the first page.

        doc.close()
        
        if not flags:
            flags.append("No obvious signs of tampering found in metadata.")

    except Exception as e:
        print(f"Error analyzing PDF: {e}")
        flags.append("Could not analyze the document due to an internal error.")
        suspicion_score = -1 # Indicates an error

    return {"score": min(suspicion_score, 100), "flags": flags}