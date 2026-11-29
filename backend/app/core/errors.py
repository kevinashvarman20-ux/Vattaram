from datetime import datetime, timezone
import logging
from typing import Any
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.schemas.common import ErrorDetail, ErrorResponse

logger = logging.getLogger(__name__)


class AppException(Exception):
    """Domain-level exception rendered using the standard ErrorResponse envelope."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int = 400,
        code: str = "APP_ERROR",
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details


def _get_request_id(request: Request) -> str:
    request_id = getattr(request.state, "request_id", None)
    return str(request_id) if request_id else str(uuid4())


def _build_error_response(
    request: Request,
    *,
    status_code: int,
    code: str,
    message: str,
    details: Any = None,
) -> JSONResponse:
    payload = ErrorResponse(
        success=False,
        error=ErrorDetail(
            code=code,
            message=message,
            details=details,
            request_id=_get_request_id(request),
            timestamp=datetime.now(timezone.utc),
        ),
    )
    return JSONResponse(status_code=status_code, content=payload.model_dump(mode="json"))


def register_exception_handlers(app: FastAPI) -> None:
    """Register global structured exception handlers on the FastAPI app."""

    @app.exception_handler(AppException)
    async def handle_app_exception(request: Request, exc: AppException) -> JSONResponse:
        return _build_error_response(
            request,
            status_code=exc.status_code,
            code=exc.code,
            message=exc.message,
            details=exc.details,
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(
        request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        return _build_error_response(
            request,
            status_code=exc.status_code,
            code=f"HTTP_{exc.status_code}",
            message=str(exc.detail),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized_errors = [
            {
                "location": list(err.get("loc", [])),
                "message": err.get("msg", "Invalid value"),
                "type": err.get("type", "validation_error"),
            }
            for err in exc.errors()
        ]
        return _build_error_response(
            request,
            status_code=422,
            code="VALIDATION_ERROR",
            message="Request validation failed.",
            details=sanitized_errors,
        )

    @app.exception_handler(APIError)
    async def handle_postgrest_error(request: Request, exc: APIError) -> JSONResponse:
        pg_code = getattr(exc, "code", None)
        if pg_code == "22P02":
            return _build_error_response(
                request,
                status_code=422,
                code="INVALID_IDENTIFIER",
                message="Invalid identifier format.",
            )
        if pg_code == "23503":
            return _build_error_response(
                request,
                status_code=422,
                code="INVALID_REFERENCE",
                message="Referenced record does not exist.",
            )
        if pg_code == "23505":
            return _build_error_response(
                request,
                status_code=409,
                code="DUPLICATE_RECORD",
                message="A matching record already exists.",
            )
        request_id = _get_request_id(request)
        logger.exception("Database API error [request_id=%s]: %s", request_id, pg_code)
        return _build_error_response(
            request,
            status_code=500,
            code="DATABASE_ERROR",
            message="Unable to complete database operation.",
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(
        request: Request, exc: Exception
    ) -> JSONResponse:
        request_id = _get_request_id(request)
        logger.exception("Unhandled exception [request_id=%s]: %s", request_id, type(exc).__name__)
        return _build_error_response(
            request,
            status_code=500,
            code="INTERNAL_SERVER_ERROR",
            message="An unexpected internal error occurred.",
        )
