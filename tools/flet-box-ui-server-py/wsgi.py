"""WSGI entry point for PythonAnywhere.

PythonAnywhere serves web apps through WSGI; FastAPI is ASGI, so this file
wraps it with a2wsgi. In the PythonAnywhere Web tab, set:
  - Source directory: /home/<tu-usuario>/flet-box-UI/flet-box-ui-server-py
  - WSGI configuration file: /var/www/<tu-usuario>_pythonanywhere_com_wsgi.py
    and paste the snippet from README.md into it.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from a2wsgi import ASGIMiddleware
from app import app

application = ASGIMiddleware(app)
