"""Real SMTP email sending and connection verification for Network Navigator."""

import re
import smtplib
from email.message import EmailMessage
from email.utils import make_msgid

from django.conf import settings

EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')


class SMTPDeliveryError(Exception):
    """Raised when SMTP is unconfigured, authentication fails, or delivery is rejected."""


def _get_smtp_config() -> dict:
    host = getattr(settings, 'SMTP_HOST', '') or getattr(settings, 'EMAIL_HOST', '')
    port = int(getattr(settings, 'SMTP_PORT', 587) or 587)
    secure = bool(getattr(settings, 'SMTP_SECURE', False))
    user = getattr(settings, 'SMTP_USER', '') or getattr(settings, 'EMAIL_HOST_USER', '')
    password = getattr(settings, 'SMTP_PASS', '') or getattr(settings, 'EMAIL_HOST_PASSWORD', '')
    sender = getattr(settings, 'SMTP_FROM', '') or getattr(settings, 'DEFAULT_FROM_EMAIL', '') or user
    return {
        'host': host.strip(),
        'port': port,
        'secure': secure,
        'user': user.strip(),
        'password': password.strip(),
        'sender': sender.strip(),
    }


def _open_smtp_client(cfg: dict):
    if not cfg['host'] or not cfg['user'] or not cfg['password']:
        raise SMTPDeliveryError(
            'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in .env.'
        )
    if cfg['secure']:
        client = smtplib.SMTP_SSL(cfg['host'], cfg['port'], timeout=15)
        client.ehlo()
    else:
        client = smtplib.SMTP(cfg['host'], cfg['port'], timeout=15)
        client.ehlo()
        client.starttls()
        client.ehlo()
    client.login(cfg['user'], cfg['password'])
    return client


def verify_smtp_connection() -> dict:
    """Test SMTP connectivity and authentication without sending an email or exposing secrets."""
    cfg = _get_smtp_config()
    if not cfg['host'] or not cfg['user'] or not cfg['password']:
        return {
            'configured': False,
            'connected': False,
            'smtp_host': cfg['host'] or None,
            'smtp_port': cfg['port'],
            'sender': cfg['sender'] or None,
            'error': 'SMTP_HOST, SMTP_USER, or SMTP_PASS is missing in backend .env.',
        }
    try:
        with _open_smtp_client(cfg) as client:
            code, _ = client.noop()
        return {
            'configured': True,
            'connected': code == 250,
            'smtp_host': cfg['host'],
            'smtp_port': cfg['port'],
            'sender': cfg['sender'],
            'error': None,
        }
    except smtplib.SMTPAuthenticationError:
        return {
            'configured': True,
            'connected': False,
            'smtp_host': cfg['host'],
            'smtp_port': cfg['port'],
            'sender': cfg['sender'],
            'error': 'SMTP authentication failed. Check SMTP_USER and your 16-digit Google App Password.',
        }
    except Exception as exc:
        return {
            'configured': True,
            'connected': False,
            'smtp_host': cfg['host'],
            'smtp_port': cfg['port'],
            'sender': cfg['sender'],
            'error': f'SMTP connection error: {type(exc).__name__}',
        }


def send_approved_network_email(
    recipient_email: str,
    subject: str,
    body: str,
    html_body: str | None = None,
) -> dict:
    """Send an explicitly approved email via real SMTP and return server acceptance details."""
    clean_recipient = (recipient_email or '').strip()
    if not EMAIL_RE.match(clean_recipient):
        raise SMTPDeliveryError('Please enter a valid recipient email address.')
    if not subject or not subject.strip():
        raise SMTPDeliveryError('Email subject cannot be empty.')
    if not body or not body.strip():
        raise SMTPDeliveryError('Email body cannot be empty.')

    cfg = _get_smtp_config()
    msg = EmailMessage()
    message_id = make_msgid(domain=cfg['sender'].split('@')[-1] if '@' in cfg['sender'] else 'careerpilot.local')
    msg['Message-ID'] = message_id
    msg['From'] = cfg['sender']
    msg['To'] = clean_recipient
    msg['Subject'] = subject.strip()
    msg.set_content(body.strip())
    if html_body and html_body.strip():
        msg.add_alternative(html_body.strip(), subtype='html')

    try:
        with _open_smtp_client(cfg) as client:
            refused = client.send_message(msg)
    except SMTPDeliveryError:
        raise
    except smtplib.SMTPAuthenticationError as exc:
        raise SMTPDeliveryError(
            'Gmail SMTP authentication failed. Verify SMTP_USER and your Google App Password.'
        ) from exc
    except smtplib.SMTPRecipientsRefused as exc:
        raise SMTPDeliveryError(f'Recipient address was rejected by SMTP server: {clean_recipient}') from exc
    except smtplib.SMTPException as exc:
        raise SMTPDeliveryError(f'SMTP delivery failed: {type(exc).__name__}') from exc
    except OSError as exc:
        raise SMTPDeliveryError(f'Could not connect to SMTP server ({cfg["host"]}:{cfg["port"]}).') from exc

    if clean_recipient in refused:
        raise SMTPDeliveryError(f'SMTP server refused recipient: {clean_recipient}')

    return {
        'sent': True,
        'delivery_mode': 'smtp',
        'smtp_host': cfg['host'],
        'sender': cfg['sender'],
        'message_id': message_id,
        'accepted_recipients': [clean_recipient],
        'rejected_recipients': refused,
        'note': 'Accepted by SMTP server (delivery to recipient inbox depends on receiving mail server).',
    }
