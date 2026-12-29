"""Entry point for Vercel: serves the Django backend from the repository root.

The backend imports `ai_engine`, which sits next to `backend/`, so Vercel has to
bundle the whole repository and find Django's modules inside `backend/`.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'backend'))

from config.wsgi import application  # noqa: E402

app = application
