
import re

from edurag.services.preprocessing.text_normalizer import (
    normalize_text,
)


def clean_content_block(block: dict) -> dict:
    """
    Clean individual content blocks while
    preserving their original structure.
    """

    block_type = block.get("type")

    cleaned = block.copy()

    if block_type in {"heading", "paragraph"}:

        cleaned["text"] = normalize_text(
            block.get("text", "")
        )

    elif block_type == "list":

        cleaned["items"] = [
            normalize_text(item)
            for item in block.get("items", [])
            if isinstance(item, str) and normalize_text(item)
        ]

    elif block_type == "table":

        if "headers" in block:
            cleaned["headers"] = [
                normalize_text(str(cell))
                for cell in block["headers"]
            ]

        cleaned["rows"] = [
            [
                normalize_text(str(cell))
                for cell in row
            ]
            for row in block.get("rows", [])
        ]

    return cleaned


def clean_pages(pages: list) -> list:
    """Clean every page while preserving page numbers."""

    cleaned_pages = []

    for page in pages:

        cleaned_page = page.copy()

        cleaned_page["content"] = [
            clean_content_block(block)
            for block in page.get("content", [])
            if isinstance(block, dict)
        ]

        cleaned_pages.append(cleaned_page)

    return cleaned_pages


def remove_repeated_headers_footers(
    pages: list,
    min_occurrences: int = 3,
) -> list:
    """
    Detect repeated standalone text blocks appearing
    near the beginning or end of pages.

    Only remove candidates found in at least
    min_occurrences different pages.
    """

    candidates = {}

    for page in pages:

        content = page.get("content", [])

        if not content:
            continue

        boundary_blocks = (
            content[:2] + content[-2:]
        )

        seen_on_page = set()

        for block in boundary_blocks:

            if block.get("type") not in {
                "paragraph",
                "heading",
            }:
                continue

            text = normalize_text(
                block.get("text", "")
            )

            if not text:
                continue

            key = text.casefold()

            if key not in seen_on_page:
                candidates[key] = (
                    candidates.get(key, 0) + 1
                )

                seen_on_page.add(key)

    repeated = {
        text
        for text, count in candidates.items()
        if count >= min_occurrences
    }

    cleaned_pages = []

    for page in pages:

        cleaned_page = page.copy()

        cleaned_page["content"] = [
            block
            for block in page.get("content", [])
            if not (
                block.get("type") in {
                    "paragraph",
                    "heading",
                }
                and normalize_text(
                    block.get("text", "")
                ).casefold() in repeated
            )
        ]

        cleaned_pages.append(cleaned_page)

    return cleaned_pages
