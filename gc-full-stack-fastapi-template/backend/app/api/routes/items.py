"""Items domain — in-place Graft Receiver (was FastAPI APIRouter + Depends)."""

from __future__ import annotations

import uuid
from contextlib import contextmanager

from sqlmodel import Session, col, func, select

from app.api.routes.item_dto import ItemDto, ItemsDto
from app.core.db import engine
from app.models import Item, ItemCreate, ItemUpdate


def _dto(item: Item) -> ItemDto:
    return ItemDto(
        id=str(item.id),
        title=item.title,
        description=item.description or "",
        owner_id=str(item.owner_id),
    )


@contextmanager
def _session():
    with Session(engine) as session:
        yield session


def _get_authorized(session: Session, item_id: str, owner_id: str, is_superuser: bool) -> Item:
    item = session.get(Item, uuid.UUID(item_id))
    if not item:
        raise LookupError("Item not found")
    if not is_superuser and item.owner_id != uuid.UUID(owner_id):
        raise PermissionError("Not enough permissions")
    return item


class Items:
    @staticmethod
    def ping() -> str:
        return "items-ok"

    @staticmethod
    def read_items(
        owner_id: str, is_superuser: bool, skip: int = 0, limit: int = 100
    ) -> ItemsDto:
        owner_uuid = uuid.UUID(owner_id)
        with _session() as session:
            if is_superuser:
                count = session.exec(select(func.count()).select_from(Item)).one()
                rows = session.exec(
                    select(Item).order_by(col(Item.created_at).desc()).offset(skip).limit(limit)
                ).all()
            else:
                count = session.exec(
                    select(func.count()).select_from(Item).where(Item.owner_id == owner_uuid)
                ).one()
                rows = session.exec(
                    select(Item)
                    .where(Item.owner_id == owner_uuid)
                    .order_by(col(Item.created_at).desc())
                    .offset(skip)
                    .limit(limit)
                ).all()
            return ItemsDto(data=[_dto(i) for i in rows], count=count)

    @staticmethod
    def read_item(owner_id: str, is_superuser: bool, id: str) -> ItemDto:
        with _session() as session:
            return _dto(_get_authorized(session, id, owner_id, is_superuser))

    @staticmethod
    def create_item(owner_id: str, title: str, description: str) -> ItemDto:
        item_in = ItemCreate(title=title, description=description or None)
        with _session() as session:
            item = Item.model_validate(item_in, update={"owner_id": uuid.UUID(owner_id)})
            session.add(item)
            session.commit()
            session.refresh(item)
            return _dto(item)

    @staticmethod
    def update_item(
        owner_id: str, is_superuser: bool, id: str, title: str, description: str
    ) -> ItemDto:
        with _session() as session:
            item = _get_authorized(session, id, owner_id, is_superuser)
            item.sqlmodel_update(
                ItemUpdate(title=title, description=description).model_dump(exclude_unset=True)
            )
            session.add(item)
            session.commit()
            session.refresh(item)
            return _dto(item)

    @staticmethod
    def delete_item(owner_id: str, is_superuser: bool, id: str) -> str:
        with _session() as session:
            item = _get_authorized(session, id, owner_id, is_superuser)
            session.delete(item)
            session.commit()
            return "Item deleted successfully"
