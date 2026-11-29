from dataclasses import dataclass
from functools import lru_cache
from typing import Any, Callable

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import httpx
import jwt
from jwt import PyJWKClient

from app.core.config import Settings, get_settings
from app.core.errors import AppException
from app.database.connection import get_repository, get_supabase_anon_client
from app.database.repositories.base import DatabaseRepository
from app.models.enums import UserRole

bearer_scheme = HTTPBearer(auto_error=False)


class _HttpxPyJWKClient(PyJWKClient):
    """PyJWKClient subclass fetching JWKS via httpx for reliable TLS/HTTP2 behavior."""

    def fetch_data(self) -> Any:
        with httpx.Client(timeout=float(self.timeout)) as client:
            response = client.get(self.uri, headers=self.headers)
            response.raise_for_status()
            return response.json()


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return _HttpxPyJWKClient(jwks_url, cache_keys=True, lifespan=3600, timeout=15)


@dataclass(frozen=True)
class TokenIdentity:
    """Verified identity extracted from Supabase access token."""

    user_id: str
    email: str | None = None
    full_name: str = "Farmer"


@dataclass(frozen=True)
class AuthenticatedUser:
    """Authoritative authenticated user resolved from token + DB profile."""

    id: str
    email: str | None
    full_name: str
    role: UserRole
    district_id: str | None
    preferred_language: str
    speech_language: str


class TokenVerifier:
    """Verifies Supabase Bearer JWTs server-side without trusting frontend role claims."""

    @staticmethod
    def _claims_to_identity(claims: dict) -> TokenIdentity:
        user_id = claims.get("sub")
        if not user_id:
            raise AppException(
                "Invalid authentication token subject.",
                status_code=401,
                code="INVALID_TOKEN",
            )
        meta = claims.get("user_metadata") or {}
        return TokenIdentity(
            user_id=str(user_id),
            email=claims.get("email"),
            full_name=str(meta.get("full_name") or "Farmer"),
        )

    def verify(self, token: str, settings: Settings) -> TokenIdentity:
        try:
            header = jwt.get_unverified_header(token)
        except jwt.PyJWTError as exc:
            raise AppException(
                "Malformed authentication token.",
                status_code=401,
                code="INVALID_TOKEN",
            ) from exc

        alg = header.get("alg")
        if alg == "HS256" and settings.SUPABASE_JWT_SECRET.strip():
            try:
                claims = jwt.decode(
                    token,
                    settings.SUPABASE_JWT_SECRET.strip(),
                    algorithms=["HS256"],
                    audience="authenticated",
                )
                return self._claims_to_identity(claims)
            except jwt.ExpiredSignatureError as exc:
                raise AppException(
                    "Authentication session expired.",
                    status_code=401,
                    code="TOKEN_EXPIRED",
                ) from exc
            except jwt.PyJWTError as exc:
                raise AppException(
                    "Invalid authentication token.",
                    status_code=401,
                    code="INVALID_TOKEN",
                ) from exc

        if alg in ("ES256", "RS256", "EdDSA") and settings.SUPABASE_URL.strip():
            jwks_url = (
                f"{settings.SUPABASE_URL.strip().rstrip('/')}"
                "/auth/v1/.well-known/jwks.json"
            )
            try:
                signing_key = _get_jwk_client(jwks_url).get_signing_key_from_jwt(
                    token
                )
                claims = jwt.decode(
                    token,
                    signing_key.key,
                    algorithms=[alg],
                    audience="authenticated",
                )
                return self._claims_to_identity(claims)
            except jwt.ExpiredSignatureError as exc:
                raise AppException(
                    "Authentication session expired.",
                    status_code=401,
                    code="TOKEN_EXPIRED",
                ) from exc
            except jwt.PyJWTError as exc:
                raise AppException(
                    "Invalid authentication token.",
                    status_code=401,
                    code="INVALID_TOKEN",
                ) from exc
            except Exception as exc:
                # Fallback to Supabase Auth user verification before reporting 503
                try:
                    fallback_user = (
                        get_supabase_anon_client(settings).auth.get_user(token)
                    )
                    auth_u = getattr(fallback_user, "user", None)
                    if auth_u and getattr(auth_u, "id", None):
                        meta = getattr(auth_u, "user_metadata", None) or {}
                        return TokenIdentity(
                            user_id=str(auth_u.id),
                            email=getattr(auth_u, "email", None),
                            full_name=str(meta.get("full_name") or "Farmer"),
                        )
                except Exception:
                    pass
                raise AppException(
                    "Authentication key verification service is temporarily unavailable.",
                    status_code=503,
                    code="AUTH_UNAVAILABLE",
                ) from exc

        client = get_supabase_anon_client(settings)
        try:
            user_resp = client.auth.get_user(token)
        except Exception as exc:
            raise AppException(
                "Invalid or expired authentication token.",
                status_code=401,
                code="INVALID_TOKEN",
            ) from exc

        auth_user = getattr(user_resp, "user", None)
        if not auth_user or not getattr(auth_user, "id", None):
            raise AppException(
                "Invalid or expired authentication token.",
                status_code=401,
                code="INVALID_TOKEN",
            )
        meta = getattr(auth_user, "user_metadata", None) or {}
        return TokenIdentity(
            user_id=str(auth_user.id),
            email=getattr(auth_user, "email", None),
            full_name=str(meta.get("full_name") or "Farmer"),
        )


def get_token_verifier() -> TokenVerifier:
    """Return the token verifier dependency (overrideable in isolated tests)."""
    return TokenVerifier()


def _resolve_user(
    token: str,
    settings: Settings,
    verifier: TokenVerifier,
    repo: DatabaseRepository,
) -> AuthenticatedUser:
    identity = verifier.verify(token, settings)
    profile = repo.get_profile(identity.user_id)
    if not profile:
        profile = repo.create_profile_if_missing(
            identity.user_id, identity.email, identity.full_name
        )

    if not profile.get("is_active", True):
        raise AppException(
            "User account is inactive.",
            status_code=403,
            code="ACCOUNT_INACTIVE",
        )

    return AuthenticatedUser(
        id=str(profile["id"]),
        email=profile.get("email") or identity.email,
        full_name=str(profile.get("full_name") or identity.full_name),
        role=UserRole(profile["role"]),
        district_id=profile.get("district_id"),
        preferred_language=profile.get("preferred_language", "ta"),
        speech_language=profile.get("speech_language", "ta-IN"),
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
    verifier: TokenVerifier = Depends(get_token_verifier),
    repo: DatabaseRepository = Depends(get_repository),
) -> AuthenticatedUser:
    """Require valid Bearer token and resolve authoritative DB role."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AppException(
            "Authentication credentials were not provided.",
            status_code=401,
            code="UNAUTHORIZED",
        )
    return _resolve_user(credentials.credentials, settings, verifier, repo)


def get_optional_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
    verifier: TokenVerifier = Depends(get_token_verifier),
    repo: DatabaseRepository = Depends(get_repository),
) -> AuthenticatedUser | None:
    """Resolve current user when Bearer token is present; return None for anonymous callers."""
    if credentials is None:
        return None
    if credentials.scheme.lower() != "bearer":
        raise AppException(
            "Malformed authentication header.",
            status_code=401,
            code="UNAUTHORIZED",
        )
    return _resolve_user(credentials.credentials, settings, verifier, repo)


def require_roles(*allowed_roles: UserRole) -> Callable[..., AuthenticatedUser]:
    """Enforce server-side role authorization based strictly on persisted DB roles."""

    def _dependency(
        user: AuthenticatedUser = Depends(get_current_user),
    ) -> AuthenticatedUser:
        if user.role not in allowed_roles:
            raise AppException(
                "You do not have permission to perform this action.",
                status_code=403,
                code="FORBIDDEN",
            )
        return user

    return _dependency
