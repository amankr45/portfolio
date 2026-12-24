"""
File Storage Exception
"""


class FileStorageException(
    Exception,
):
    """
    Raised when a file storage
    operation fails.
    """

    def __init__(
        self,
        message: str,
    ):
        super().__init__(message)
