import hashlib

import pymupdf


class ResumeExtractionError(Exception):
    """Raised when an uploaded PDF cannot be parsed or contains no text."""


def compute_file_hash(file_bytes: bytes) -> str:
    """Return SHA-256 hex digest for uploaded resume bytes."""
    return hashlib.sha256(file_bytes).hexdigest()


def extract_pdf_text(file_bytes: bytes) -> str:
    """Extract readable text from a PDF byte payload using PyMuPDF."""
    if not file_bytes:
        raise ResumeExtractionError('Uploaded PDF file is empty.')

    try:
        doc = pymupdf.open(stream=file_bytes, filetype='pdf')
    except Exception as exc:
        raise ResumeExtractionError('Unable to read the uploaded PDF file.') from exc

    try:
        if doc.page_count == 0:
            raise ResumeExtractionError('The uploaded PDF contains no pages.')
        pages_text = [page.get_text('text').strip() for page in doc]
    finally:
        doc.close()

    extracted = '\n\n'.join(text for text in pages_text if text)
    if not extracted.strip():
        raise ResumeExtractionError(
            'No extractable text found in the PDF. Please upload a text-based PDF.'
        )
    return extracted
