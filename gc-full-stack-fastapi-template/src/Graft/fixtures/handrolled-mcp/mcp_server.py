"""Hand-rolled FastMCP control — same ItemReceiver ops, for simplicity LOC contrast.

Not used by the Graftcode lane. Mirrors community/py-ai-backend/mcp_server.py:
explicit tool wrappers + schemas instead of Gateway /mcp URL-only config.

Run (optional):
  python3 -m venv .venv && .venv/bin/pip install mcp
  PYTHONPATH=../../ItemReceiver .venv/bin/python mcp_server.py
"""

from __future__ import annotations

from mcp.server.fastmcp import FastMCP

from item_receiver import ItemReceiver

mcp = FastMCP("gc-fastapi-items-handrolled")


@mcp.tool()
def list_items_json() -> str:
    """List all items as a JSON string with data[] and count."""
    return ItemReceiver.list_items_json()


@mcp.tool()
def create_item(title: str, description: str) -> str:
    """Create an item; returns the new item id."""
    return ItemReceiver.create_item(title, description)


@mcp.tool()
def get_item_json(item_id: str) -> str:
    """Get one item as JSON by id."""
    return ItemReceiver.get_item_json(item_id)


@mcp.tool()
def count_items() -> int:
    """Return the number of items in the store."""
    return ItemReceiver.count_items()


if __name__ == "__main__":
    mcp.run()
