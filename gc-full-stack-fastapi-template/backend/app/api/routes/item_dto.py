"""Portable Graft DTOs for items (plain dataclasses — not SQLModel response models)."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass
class ItemDto:
    id: str
    title: str
    description: str
    owner_id: str


@dataclass
class ItemsDto:
    data: list[ItemDto]
    count: int
