"""Email sending service for user-approved Network Navigator messages."""

from django.conf import settings
from django.core.mail import send_mail


def send_approved_network_email(recipient_email: str, subject: str, body: str) -> dict:
    """Send an explicitly approved email via Django's configured email backend."""
    if not recipient_email or not recipient_email.strip():
        raise ValueError('A valid recipient email address is required.')
    if not subject or not subject.strip():
        raise ValueError('Email subject cannot be empty.')
    if not body or not body.strip():
        raise ValueError('Email body cannot be empty.')

    smtp_configured = bool(getattr(settings, 'EMAIL_HOST', ''))
    send_mail(
        subject=subject.strip(),
        message=body.strip(),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[recipient_email.strip()],
        fail_silently=False,
    )
    return {
        'sent': True,
        'smtp_configured': smtp_configured,
        'delivery_mode': 'smtp' if smtp_configured else 'console_preview',
    }
