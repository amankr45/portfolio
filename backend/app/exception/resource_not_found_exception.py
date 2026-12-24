"""
Resource Not Found Exception
"""


class ResourceNotFoundException(
    Exception,
):
    """
    Raised when a requested
    resource does not exist.
    """

    def __init__(
        self,
        message: str,
    ):
        super().__init__(message)
