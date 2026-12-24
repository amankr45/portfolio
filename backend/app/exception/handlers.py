"""
Global Exception Handlers
"""

from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

_LOCATION_PREFIXES = {"body", "query", "path", "header", "cookie"}


def _extract_field_name(loc: tuple[Any, ...] | list[Any]) -> str | None:
    if not loc:
        return None
    parts = list(loc)
    if len(parts) > 1 and parts[0] in _LOCATION_PREFIXES:
        parts = parts[1:]
    elif len(parts) == 1 and parts[0] in _LOCATION_PREFIXES:
        return None
    return ".".join(str(part) for part in parts)


def _format_validation_message(field_name: str, err: dict[str, Any]) -> str:
    err_type = err.get("type", "")
    ctx = err.get("ctx") or {}
    raw_msg = str(err.get("msg", "Invalid value."))

    if err_type == "missing":
        return "This field is required."

    if err_type == "string_too_short":
        min_length = ctx.get("min_length")
        if min_length is not None:
            unit = "character" if min_length == 1 else "characters"
            return f"Must be at least {min_length} {unit}."

    if err_type == "string_too_long":
        max_length = ctx.get("max_length")
        if max_length is not None:
            unit = "character" if max_length == 1 else "characters"
            return f"Must be at most {max_length} {unit}."

    if err_type == "value_error" and (
        field_name == "email" or "email address" in raw_msg.lower()
    ):
        return "Please enter a valid email address."

    if err_type == "string_type":
        return "Must be a valid text value."

    cleaned = raw_msg
    if cleaned.startswith("Value error, "):
        cleaned = cleaned[len("Value error, "):]
    if cleaned:
        cleaned = cleaned[0].upper() + cleaned[1:]
        if not cleaned.endswith("."):
            cleaned += "."
    return cleaned or "Invalid value."


def _build_field_errors(errors: list[dict[str, Any]]) -> dict[str, str]:
    field_errors: dict[str, str] = {}
    for err in errors:
        field_name = _extract_field_name(err.get("loc", ()))
        if not field_name or field_name in field_errors:
            continue
        field_errors[field_name] = _format_validation_message(field_name, err)
    return field_errors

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
        raw_errors = exception.errors()
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "error": "Request validation failed",
                "details": jsonable_encoder(raw_errors),
                "field_errors": _build_field_errors(raw_errors),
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