"""Items tests — TestClient/JWT → Graft Items Receiver surface."""

from __future__ import annotations

import uuid

import pytest
from sqlmodel import Session, select

from app.api.routes.items import Items
from app.core.config import settings
from app.models import User
from tests.utils.item import create_random_item
from tests.utils.user import create_random_user


def _su(db: Session) -> User:
    user = db.exec(select(User).where(User.email == settings.FIRST_SUPERUSER)).first()
    assert user and user.id
    return user


def test_create_item(db: Session) -> None:
    su = _su(db)
    created = Items.create_item(str(su.id), "Foo", "Fighters")
    assert created.title == "Foo" and created.description == "Fighters"
    assert created.id and created.owner_id == str(su.id)


def test_read_item(db: Session) -> None:
    su, item = _su(db), create_random_item(db)
    content = Items.read_item(str(su.id), True, str(item.id))
    assert content.title == item.title
    assert content.description == (item.description or "")
    assert content.id == str(item.id) and content.owner_id == str(item.owner_id)


def test_read_item_not_found(db: Session) -> None:
    with pytest.raises(LookupError, match="Item not found"):
        Items.read_item(str(_su(db).id), True, str(uuid.uuid4()))


def test_read_item_not_enough_permissions(db: Session) -> None:
    item, other = create_random_item(db), create_random_user(db)
    with pytest.raises(PermissionError, match="Not enough permissions"):
        Items.read_item(str(other.id), False, str(item.id))


def test_read_items(db: Session) -> None:
    create_random_item(db)
    create_random_item(db)
    content = Items.read_items(str(_su(db).id), True)
    assert len(content.data) >= 2 and content.count >= 2


def test_update_item(db: Session) -> None:
    su, item = _su(db), create_random_item(db)
    content = Items.update_item(str(su.id), True, str(item.id), "Updated title", "Updated description")
    assert content.title == "Updated title" and content.description == "Updated description"
    assert content.id == str(item.id) and content.owner_id == str(item.owner_id)


def test_update_item_not_found(db: Session) -> None:
    with pytest.raises(LookupError, match="Item not found"):
        Items.update_item(str(_su(db).id), True, str(uuid.uuid4()), "Updated title", "Updated description")


def test_update_item_not_enough_permissions(db: Session) -> None:
    item, other = create_random_item(db), create_random_user(db)
    with pytest.raises(PermissionError, match="Not enough permissions"):
        Items.update_item(str(other.id), False, str(item.id), "Updated title", "Updated description")


def test_delete_item(db: Session) -> None:
    su, item = _su(db), create_random_item(db)
    assert Items.delete_item(str(su.id), True, str(item.id)) == "Item deleted successfully"


def test_delete_item_not_found(db: Session) -> None:
    with pytest.raises(LookupError, match="Item not found"):
        Items.delete_item(str(_su(db).id), True, str(uuid.uuid4()))


def test_delete_item_not_enough_permissions(db: Session) -> None:
    item, other = create_random_item(db), create_random_user(db)
    with pytest.raises(PermissionError, match="Not enough permissions"):
        Items.delete_item(str(other.id), False, str(item.id))
