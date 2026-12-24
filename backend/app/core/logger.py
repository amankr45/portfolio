"""
Application Logger

Centralized logging configuration for the application.
"""

import logging

# ==========================================================
# Logging Configuration
# ==========================================================

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)

# ==========================================================
# Logger
# ==========================================================

logger = logging.getLogger("portfolio")
