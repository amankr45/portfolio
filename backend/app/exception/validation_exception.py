"""
Validation Exception
"""


class ValidationException(
    Exception,
):
    """
    Raised when validation fails.
    """

    def __init__(
        self,
        message: str,
    ):
        super().__init__(message)
