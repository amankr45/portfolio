"""
Contact Constants
"""

from enum import Enum


class ContactStatus(str, Enum):
    """
    Status values for contact inbox messages.
    """

    UNREAD = "unread"
    READ = "read"
    ARCHIVED = "archived"
