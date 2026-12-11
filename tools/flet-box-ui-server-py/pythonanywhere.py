"""ASGI entry point for PythonAnywhere's Uvicorn hosting.

PythonAnywhere's ASGI hosting runs Uvicorn from the virtualenv with a
UNIX socket handed in by the platform (${DOMAIN_SOCKET}); the command it
registers is equivalent to:

    uvicorn --app-dir <this folder> --uds ${DOMAIN_SOCKET} pythonanywhere:app

Loading .env here (before importing the app) lets FLETBOX_APP_ROOT and
CORS_* variables take effect exactly as they would locally.
"""

import sys
from pathlib import Path

_BASE_DIR = Path(__file__).resolve().parent

# Uvicorn may be launched from the virtualenv directory rather than this
# one, so neither this file nor the app module is importable without help.
if str(_BASE_DIR) not in sys.path:
    sys.path.insert(0, str(_BASE_DIR))

try:
    from dotenv import load_dotenv

    load_dotenv(_BASE_DIR / ".env")
except ImportError:  # python-dotenv is in requirements, but local runs may skip it
    pass

from app import app  # noqa: E402

application = app
