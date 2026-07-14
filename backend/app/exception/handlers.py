"""
Global Exception Handlers
"""

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.file_storage_exception import (
    FileStorageException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.exception.validation_exception import (
    ValidationException,
)


def register_exception_handlers(
    app: FastAPI,
) -> None:
    """
    Register global exception handlers.
    
    All error responses follow the format:
    {
        "error": "Human-readable error message",
        "details": {...}  # Optional detailed error information
    }
    """

    @app.exception_handler(
        DuplicateResourceException,
    )
    async def duplicate_resource_exception_handler(
        request: Request,
        exception: DuplicateResourceException,
    ):
        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content={
                "error": str(exception),
                "details": None,
            },
        )

    @app.exception_handler(
        ResourceNotFoundException,
    )
    async def resource_not_found_exception_handler(
        request: Request,
        exception: ResourceNotFoundException,
    ):
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={
                "error": str(exception),
                "details": None,
            },
        )

    @app.exception_handler(
        ValidationException,
    )
    async def validation_exception_handler(
        request: Request,
        exception: ValidationException,
    ):
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={
                "error": str(exception),
                "details": None,
            },
        )

    @app.exception_handler(
        FileStorageException,
    )
    async def file_storage_exception_handler(
        request: Request,
        exception: FileStorageException,
    ):
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": str(exception),
                "details": None,
            },
        )

    @app.exception_handler(
        RequestValidationError,
    )
    async def request_validation_exception_handler(
        request: Request,
        exception: RequestValidationError,
    ):
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "error": "Request validation failed",
                "details": exception.errors(),
            },
        )

    @app.exception_handler(
        Exception,
    )
    async def generic_exception_handler(
        request: Request,
        exception: Exception,
    ):
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": "Internal Server Error",
                "details": None,
            },
        )