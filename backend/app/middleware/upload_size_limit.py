"""
Upload Size Limit Middleware

Rejects oversized POST /upload requests early at the ASGI layer before
Starlette buffers or spools the multipart request body.
"""

from fastapi import status
from fastapi.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.upload_config import MAX_UPLOAD_REQUEST_BODY_SIZE


class _RequestBodyTooLargeError(Exception):
    """Internal signal raised when streamed request bytes exceed the limit."""


class UploadSizeLimitMiddleware:
    """
    Lightweight pure-ASGI middleware enforcing a maximum request body size
    on POST /upload requests via both Content-Length and streamed byte counting.
    """

    def __init__(
        self,
        app: ASGIApp,
        max_body_size: int = MAX_UPLOAD_REQUEST_BODY_SIZE,
    ) -> None:
        self.app = app
        self.max_body_size = max_body_size

    @staticmethod
    def _is_upload_post(scope: Scope) -> bool:
        if scope.get("type") != "http":
            return False

        if scope.get("method", "").upper() != "POST":
            return False

        path = scope.get("path", "").rstrip("/")
        return path == "/upload"

    @staticmethod
    def _get_content_length(scope: Scope) -> int | None:
        for header_name, header_value in scope.get("headers", []):
            if header_name.lower() == b"content-length":
                try:
                    return int(header_value.decode("ascii").strip())
                except (UnicodeDecodeError, ValueError):
                    return None
        return None

    @staticmethod
    def _too_large_response() -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            content={
                "detail": "Maximum file size is 10 MB.",
            },
        )

    async def __call__(
        self,
        scope: Scope,
        receive: Receive,
        send: Send,
    ) -> None:
        if not self._is_upload_post(scope):
            await self.app(scope, receive, send)
            return

        content_length = self._get_content_length(scope)
        if content_length is not None and content_length > self.max_body_size:
            response = self._too_large_response()
            await response(scope, receive, send)
            return

        bytes_received = 0
        limit_exceeded = False
        response_started = False

        async def limited_receive() -> Message:
            nonlocal bytes_received, limit_exceeded
            message = await receive()
            if message.get("type") == "http.request":
                body = message.get("body", b"")
                bytes_received += len(body)
                if bytes_received > self.max_body_size:
                    limit_exceeded = True
                    raise _RequestBodyTooLargeError()
            return message

        async def tracked_send(message: Message) -> None:
            nonlocal response_started
            if limit_exceeded:
                return
            if message.get("type") == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, limited_receive, tracked_send)
        except _RequestBodyTooLargeError:
            pass

        if limit_exceeded and not response_started:
            response = self._too_large_response()
            await response(scope, receive, send)
