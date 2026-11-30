"""Run Django commands using the same private configuration as hosted WSGI."""
import sys

from alwaysdata_wsgi import application  # noqa: F401 - initializes Django settings
from django.core.management import execute_from_command_line

if __name__ == "__main__":
    execute_from_command_line(["manage.py", *sys.argv[1:]])
