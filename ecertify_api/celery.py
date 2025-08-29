# ecertify_api/celery.py

import os
from celery import Celery

# Set the default Django settings module for the 'celery' program.
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ecertify_api.settings')

# Create a Celery instance and configure it using the settings from Django.
app = Celery('ecertify_api')

# Load task modules from all registered Django app configs.
app.config_from_object('django.conf:settings', namespace='CELERY')

# Auto-discover tasks in all installed apps. Celery will look for a tasks.py file.
app.autodiscover_tasks()