"""
Duplicate Resource Exception
"""


class DuplicateResourceException(
    Exception,
):
    """
    Raised when attempting to create
    a resource that already exists.
    """

    def __init__(
        self,
        message: str,
    ):
        super().__init__(message)
