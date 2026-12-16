"""Graftcode Receiver facades for full-stack-fastapi-template.

This module REPLACES the FastAPI routing layer (upstream app/api/routes/*.py,
app/api/deps.py, app/main.py). Everything below the routing layer - SQLModel
models, CRUD, Alembic migrations, JWT/password hashing (app/core/security.py),
email + password-reset helpers (app/utils.py) - is the unchanged upstream code.

Hosted by Graftcode Gateway (gg, python runtime). Only the classes passed via
--types become the public contract:

    LoginService  UsersService  ItemsService  UtilsService  [PrivateService: dev only]

Conventions (see MIGRATION.md):
* Auth: every protected method takes the access token as its FIRST argument
  (token: str). A browser cannot set headers on a WebSocket handshake, so the
  token travels as an explicit parameter. If the argument is empty, the
  "Authorization: Bearer <jwt>" header from Graftcode RequestContext is used
  (server-to-server callers / HTTP2 + headers).
* Errors: upstream HTTPException(status, detail) becomes an exception whose
  message is "<status>: <detail>" (gateway forwards the message to the caller).
* DTOs: plain dataclasses with str/int/bool and list[T]; UUID and datetime are
  ISO strings; upstream "null" strings are "" (empty string).
"""

import uuid as _uuid
from dataclasses import dataclass, field
from datetime import timedelta as _timedelta

import jwt as _jwt
from jwt.exceptions import InvalidTokenError as _InvalidTokenError
from pydantic import EmailStr as _EmailStr
from pydantic import TypeAdapter as _TypeAdapter
from pydantic import ValidationError as _ValidationError
from sqlmodel import Session as _Session
from sqlmodel import col as _col
from sqlmodel import delete as _delete
from sqlmodel import func as _func
from sqlmodel import select as _select

from app import crud as _crud
from app import models as _m
from app import utils as _utils
from app.core import security as _security
from app.core.config import settings as _settings
from app.core.db import engine as _engine

# --------------------------------------------------------------------------
# Public DTOs (mirror upstream response models: Token, Message, UserPublic,
# UsersPublic, ItemPublic, ItemsPublic)
# --------------------------------------------------------------------------


@dataclass
class Token:
    access_token: str = ""
    token_type: str = "bearer"


@dataclass
class Message:
    message: str = ""


@dataclass
class UserPublic:
    id: str = ""
    email: str = ""
    is_active: bool = True
    is_superuser: bool = False
    full_name: str = ""
    created_at: str = ""


@dataclass
class UsersPublic:
    data: list[UserPublic] = field(default_factory=list)
    count: int = 0


@dataclass
class ItemPublic:
    id: str = ""
    title: str = ""
    description: str = ""
    owner_id: str = ""
    created_at: str = ""


@dataclass
class ItemsPublic:
    data: list[ItemPublic] = field(default_factory=list)
    count: int = 0


# --------------------------------------------------------------------------
# Private helpers (replacement for app/api/deps.py + FastAPI error handling)
# --------------------------------------------------------------------------


class _ApiError(Exception):
    """Equivalent of fastapi.HTTPException; message = "<status>: <detail>"."""

    def __init__(self, status: int, detail: str) -> None:
        super().__init__(f"{status}: {detail}")
        self.status = status
        self.detail = detail


def _validate(model, data):  # type: ignore[no-untyped-def]
    """Validate input with the upstream SQLModel/pydantic schema (FastAPI did this)."""
    try:
        return model.model_validate(data)
    except _ValidationError as e:
        errors = e.errors()
        raise _ApiError(422, errors[0]["msg"] if errors else str(e))


def _parse_uuid(value: str) -> _uuid.UUID:
    try:
        return _uuid.UUID(str(value))
    except (ValueError, TypeError):
        raise _ApiError(422, "Input should be a valid UUID")


def _iso(dt) -> str:  # type: ignore[no-untyped-def]
    return dt.isoformat() if dt else ""


def _user_out(u: _m.User) -> UserPublic:
    return UserPublic(
        id=str(u.id),
        email=u.email,
        is_active=bool(u.is_active),
        is_superuser=bool(u.is_superuser),
        full_name=u.full_name or "",
        created_at=_iso(u.created_at),
    )


def _item_out(i: _m.Item) -> ItemPublic:
    return ItemPublic(
        id=str(i.id),
        title=i.title,
        description=i.description or "",
        owner_id=str(i.owner_id),
        created_at=_iso(i.created_at),
    )


def _resolve_token(token: str) -> str:
    token = (token or "").strip()
    if not token:
        # Server-to-server callers may send the JWT as a header instead.
        try:
            from graftcode.context import RequestContext  # optional dependency

            headers = RequestContext.current().get_headers() or {}
            for k, v in headers.items():
                if str(k).lower() == "authorization":
                    token = v if isinstance(v, str) else (v[0] if v else "")
                    break
        except Exception:
            token = ""
    if token.lower().startswith("bearer "):
        token = token[7:].strip()
    return token


def _current_user(session: _Session, token: str) -> _m.User:
    """Port of upstream deps.get_current_user (CurrentUser)."""
    try:
        payload = _jwt.decode(
            _resolve_token(token),
            _settings.SECRET_KEY,
            algorithms=[_security.ALGORITHM],
        )
        token_data = _m.TokenPayload(**payload)
    except (_InvalidTokenError, _ValidationError):
        raise _ApiError(403, "Could not validate credentials")
    user = session.get(_m.User, _parse_uuid(token_data.sub or ""))
    if not user:
        raise _ApiError(404, "User not found")
    if not user.is_active:
        raise _ApiError(400, "Inactive user")
    return user


def _superuser(session: _Session, token: str) -> _m.User:
    """Port of upstream deps.get_current_active_superuser."""
    user = _current_user(session, token)
    if not user.is_superuser:
        raise _ApiError(403, "The user doesn't have enough privileges")
    return user


def _none_if_empty(value: str):  # type: ignore[no-untyped-def]
    return value if value else None


# --------------------------------------------------------------------------
# login.py  ->  LoginService
# --------------------------------------------------------------------------


class LoginService:
    @staticmethod
    def login_access_token(username: str, password: str) -> Token:
        """POST /login/access-token - get an access token (OAuth2 username = email)."""
        with _Session(_engine) as session:
            user = _crud.authenticate(session=session, email=username, password=password)
            if not user:
                raise _ApiError(400, "Incorrect email or password")
            elif not user.is_active:
                raise _ApiError(400, "Inactive user")
            expires = _timedelta(minutes=_settings.ACCESS_TOKEN_EXPIRE_MINUTES)
            return Token(
                access_token=_security.create_access_token(user.id, expires_delta=expires)
            )

    @staticmethod
    def test_token(token: str) -> UserPublic:
        """POST /login/test-token - validate the access token."""
        with _Session(_engine) as session:
            return _user_out(_current_user(session, token))

    @staticmethod
    def recover_password(email: str) -> Message:
        """POST /password-recovery/{email} - send a reset link (no user enumeration)."""
        with _Session(_engine) as session:
            user = _crud.get_user_by_email(session=session, email=email)
            if user:
                reset_token = _utils.generate_password_reset_token(email=email)
                email_data = _utils.generate_reset_password_email(
                    email_to=user.email, email=email, token=reset_token
                )
                _utils.send_email(
                    email_to=user.email,
                    subject=email_data.subject,
                    html_content=email_data.html_content,
                )
        return Message(message="If that email is registered, we sent a password recovery link")

    @staticmethod
    def reset_password(token: str, new_password: str) -> Message:
        """POST /reset-password/ - token is the RESET token from the email link."""
        body = _validate(_m.NewPassword, {"token": token, "new_password": new_password})
        email = _utils.verify_password_reset_token(token=body.token)
        if not email:
            raise _ApiError(400, "Invalid token")
        with _Session(_engine) as session:
            user = _crud.get_user_by_email(session=session, email=email)
            if not user:
                raise _ApiError(400, "Invalid token")
            elif not user.is_active:
                raise _ApiError(400, "Inactive user")
            _crud.update_user(
                session=session,
                db_user=user,
                user_in=_m.UserUpdate(password=body.new_password),
            )
        return Message(message="Password updated successfully")

    @staticmethod
    def recover_password_html_content(token: str, email: str) -> str:
        """POST /password-recovery-html-content/{email} - superuser only, returns HTML."""
        with _Session(_engine) as session:
            _superuser(session, token)
            user = _crud.get_user_by_email(session=session, email=email)
            if not user:
                raise _ApiError(404, "The user with this username does not exist in the system.")
            reset_token = _utils.generate_password_reset_token(email=email)
            email_data = _utils.generate_reset_password_email(
                email_to=user.email, email=email, token=reset_token
            )
            return email_data.html_content


# --------------------------------------------------------------------------
# users.py  ->  UsersService
# --------------------------------------------------------------------------


class UsersService:
    @staticmethod
    def read_users(token: str, skip: int, limit: int) -> UsersPublic:
        """GET /users/ - superuser only."""
        with _Session(_engine) as session:
            _superuser(session, token)
            count = session.exec(_select(_func.count()).select_from(_m.User)).one()
            users = session.exec(
                _select(_m.User)
                .order_by(_col(_m.User.created_at).desc())
                .offset(skip)
                .limit(limit)
            ).all()
            return UsersPublic(data=[_user_out(u) for u in users], count=count)

    @staticmethod
    def create_user(
        token: str,
        email: str,
        password: str,
        full_name: str,
        is_active: bool,
        is_superuser: bool,
    ) -> UserPublic:
        """POST /users/ - superuser only."""
        user_in = _validate(
            _m.UserCreate,
            {
                "email": email,
                "password": password,
                "full_name": _none_if_empty(full_name),
                "is_active": is_active,
                "is_superuser": is_superuser,
            },
        )
        with _Session(_engine) as session:
            _superuser(session, token)
            if _crud.get_user_by_email(session=session, email=user_in.email):
                raise _ApiError(400, "The user with this email already exists in the system.")
            user = _crud.create_user(session=session, user_create=user_in)
            if _settings.emails_enabled and user_in.email:
                email_data = _utils.generate_new_account_email(
                    email_to=user_in.email, username=user_in.email, password=user_in.password
                )
                _utils.send_email(
                    email_to=user_in.email,
                    subject=email_data.subject,
                    html_content=email_data.html_content,
                )
            return _user_out(user)

    @staticmethod
    def update_user_me(token: str, full_name: str, email: str) -> UserPublic:
        """PATCH /users/me - empty email = keep current email."""
        data: dict = {"full_name": _none_if_empty(full_name)}
        if email:
            data["email"] = email
        user_in = _validate(_m.UserUpdateMe, data)
        with _Session(_engine) as session:
            current_user = _current_user(session, token)
            if user_in.email:
                existing = _crud.get_user_by_email(session=session, email=user_in.email)
                if existing and existing.id != current_user.id:
                    raise _ApiError(409, "User with this email already exists")
            current_user.sqlmodel_update(user_in.model_dump(exclude_unset=True))
            session.add(current_user)
            session.commit()
            session.refresh(current_user)
            return _user_out(current_user)

    @staticmethod
    def update_password_me(token: str, current_password: str, new_password: str) -> Message:
        """PATCH /users/me/password."""
        body = _validate(
            _m.UpdatePassword,
            {"current_password": current_password, "new_password": new_password},
        )
        with _Session(_engine) as session:
            current_user = _current_user(session, token)
            verified, _ = _security.verify_password(
                body.current_password, current_user.hashed_password
            )
            if not verified:
                raise _ApiError(400, "Incorrect password")
            if body.current_password == body.new_password:
                raise _ApiError(400, "New password cannot be the same as the current one")
            current_user.hashed_password = _security.get_password_hash(body.new_password)
            session.add(current_user)
            session.commit()
        return Message(message="Password updated successfully")

    @staticmethod
    def read_user_me(token: str) -> UserPublic:
        """GET /users/me."""
        with _Session(_engine) as session:
            return _user_out(_current_user(session, token))

    @staticmethod
    def delete_user_me(token: str) -> Message:
        """DELETE /users/me - superusers cannot delete themselves."""
        with _Session(_engine) as session:
            current_user = _current_user(session, token)
            if current_user.is_superuser:
                raise _ApiError(403, "Super users are not allowed to delete themselves")
            session.delete(current_user)
            session.commit()
        return Message(message="User deleted successfully")

    @staticmethod
    def register_user(email: str, password: str, full_name: str) -> UserPublic:
        """POST /users/signup - public sign-up."""
        user_in = _validate(
            _m.UserRegister,
            {"email": email, "password": password, "full_name": _none_if_empty(full_name)},
        )
        with _Session(_engine) as session:
            if _crud.get_user_by_email(session=session, email=user_in.email):
                raise _ApiError(400, "The user with this email already exists in the system")
            user_create = _m.UserCreate.model_validate(user_in)
            return _user_out(_crud.create_user(session=session, user_create=user_create))

    @staticmethod
    def read_user_by_id(token: str, user_id: str) -> UserPublic:
        """GET /users/{user_id} - self, or superuser for anyone."""
        uid = _parse_uuid(user_id)
        with _Session(_engine) as session:
            current_user = _current_user(session, token)
            user = session.get(_m.User, uid)
            if user == current_user:
                return _user_out(user)
            if not current_user.is_superuser:
                raise _ApiError(403, "The user doesn't have enough privileges")
            if user is None:
                raise _ApiError(404, "User not found")
            return _user_out(user)

    @staticmethod
    def update_user(
        token: str,
        user_id: str,
        email: str,
        password: str,
        full_name: str,
        is_active: bool,
        is_superuser: bool,
    ) -> UserPublic:
        """PATCH /users/{user_id} - superuser only; empty email/password = keep."""
        uid = _parse_uuid(user_id)
        data: dict = {
            "full_name": _none_if_empty(full_name),
            "is_active": is_active,
            "is_superuser": is_superuser,
        }
        if email:
            data["email"] = email
        if password:
            data["password"] = password
        user_in = _validate(_m.UserUpdate, data)
        with _Session(_engine) as session:
            _superuser(session, token)
            db_user = session.get(_m.User, uid)
            if not db_user:
                raise _ApiError(404, "The user with this id does not exist in the system")
            if user_in.email:
                existing = _crud.get_user_by_email(session=session, email=user_in.email)
                if existing and existing.id != uid:
                    raise _ApiError(409, "User with this email already exists")
            db_user = _crud.update_user(session=session, db_user=db_user, user_in=user_in)
            return _user_out(db_user)

    @staticmethod
    def delete_user(token: str, user_id: str) -> Message:
        """DELETE /users/{user_id} - superuser only, cannot delete self."""
        uid = _parse_uuid(user_id)
        with _Session(_engine) as session:
            current_user = _superuser(session, token)
            user = session.get(_m.User, uid)
            if not user:
                raise _ApiError(404, "User not found")
            if user == current_user:
                raise _ApiError(403, "Super users are not allowed to delete themselves")
            session.exec(_delete(_m.Item).where(_col(_m.Item.owner_id) == uid))
            session.delete(user)
            session.commit()
        return Message(message="User deleted successfully")


# --------------------------------------------------------------------------
# items.py  ->  ItemsService (owner-scoped; superuser sees all)
# --------------------------------------------------------------------------


def _owned_item(session: _Session, user: _m.User, item_id: str) -> _m.Item:
    item = session.get(_m.Item, _parse_uuid(item_id))
    if not item:
        raise _ApiError(404, "Item not found")
    if not user.is_superuser and (item.owner_id != user.id):
        raise _ApiError(403, "Not enough permissions")
    return item


class ItemsService:
    @staticmethod
    def read_items(token: str, skip: int, limit: int) -> ItemsPublic:
        """GET /items/ - own items (superuser: all), newest first, paginated."""
        with _Session(_engine) as session:
            user = _current_user(session, token)
            count_stmt = _select(_func.count()).select_from(_m.Item)
            stmt = _select(_m.Item)
            if not user.is_superuser:
                count_stmt = count_stmt.where(_m.Item.owner_id == user.id)
                stmt = stmt.where(_m.Item.owner_id == user.id)
            count = session.exec(count_stmt).one()
            items = session.exec(
                stmt.order_by(_col(_m.Item.created_at).desc()).offset(skip).limit(limit)
            ).all()
            return ItemsPublic(data=[_item_out(i) for i in items], count=count)

    @staticmethod
    def read_item(token: str, id: str) -> ItemPublic:
        """GET /items/{id}."""
        with _Session(_engine) as session:
            user = _current_user(session, token)
            return _item_out(_owned_item(session, user, id))

    @staticmethod
    def create_item(token: str, title: str, description: str) -> ItemPublic:
        """POST /items/ - owner = current user."""
        item_in = _validate(
            _m.ItemCreate, {"title": title, "description": _none_if_empty(description)}
        )
        with _Session(_engine) as session:
            user = _current_user(session, token)
            item = _m.Item.model_validate(item_in, update={"owner_id": user.id})
            session.add(item)
            session.commit()
            session.refresh(item)
            return _item_out(item)

    @staticmethod
    def update_item(token: str, id: str, title: str, description: str) -> ItemPublic:
        """PUT /items/{id}."""
        item_in = _validate(
            _m.ItemUpdate, {"title": title, "description": _none_if_empty(description)}
        )
        with _Session(_engine) as session:
            user = _current_user(session, token)
            item = _owned_item(session, user, id)
            item.sqlmodel_update(item_in.model_dump(exclude_unset=True))
            session.add(item)
            session.commit()
            session.refresh(item)
            return _item_out(item)

    @staticmethod
    def delete_item(token: str, id: str) -> Message:
        """DELETE /items/{id}."""
        with _Session(_engine) as session:
            user = _current_user(session, token)
            item = _owned_item(session, user, id)
            session.delete(item)
            session.commit()
        return Message(message="Item deleted successfully")


# --------------------------------------------------------------------------
# utils.py  ->  UtilsService
# --------------------------------------------------------------------------


class UtilsService:
    @staticmethod
    def test_email(token: str, email_to: str) -> Message:
        """POST /utils/test-email/ - superuser only."""
        try:
            email_to = str(_TypeAdapter(_EmailStr).validate_python(email_to))
        except _ValidationError as e:
            raise _ApiError(422, e.errors()[0]["msg"])
        with _Session(_engine) as session:
            _superuser(session, token)
        email_data = _utils.generate_test_email(email_to=email_to)
        _utils.send_email(
            email_to=email_to, subject=email_data.subject, html_content=email_data.html_content
        )
        return Message(message="Test email sent")

    @staticmethod
    def health_check() -> bool:
        """GET /utils/health-check/."""
        return True


# --------------------------------------------------------------------------
# private.py  ->  PrivateService (upstream: only when FASTAPI_ENV=development)
# Hosted only when run-gg-backend adds it to --types (development); also
# refuses to run outside development as a second guard.
# --------------------------------------------------------------------------


class PrivateService:
    @staticmethod
    def create_user(email: str, password: str, full_name: str, is_verified: bool) -> UserPublic:
        """POST /private/users/ - dev-only helper used by the Playwright tests."""
        if _settings.FASTAPI_ENV != "development":
            raise _ApiError(404, "Not Found")
        with _Session(_engine) as session:
            user = _m.User(
                email=email,
                full_name=full_name,
                hashed_password=_security.get_password_hash(password),
            )
            session.add(user)
            session.commit()
            session.refresh(user)
            return _user_out(user)
