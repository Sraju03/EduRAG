
import hashlib


def get_block_hash(block: dict) -> str:
    """Generate a hash for a content block."""

    content = block.get("text", "")

    if block.get("type") == "list":
        content = " ".join(block.get("items", []))

    elif block.get("type") == "table":
        content = str(block.get("headers", []))
        content += str(block.get("rows", []))

    normalized = str(content).strip().casefold()

    return hashlib.sha256(
        normalized.encode("utf-8")
    ).hexdigest()


def remove_consecutive_duplicates(
    pages: list,
) -> tuple[list, int]:

    cleaned_pages = []
    removed_count = 0

    for page in pages:

        cleaned_page = page.copy()
        cleaned_content = []

        previous_hash = None

        for block in page.get("content", []):

            current_hash = get_block_hash(block)

            if (
                current_hash == previous_hash
                and current_hash
            ):
                removed_count += 1
                continue

            cleaned_content.append(block)
            previous_hash = current_hash

        cleaned_page["content"] = cleaned_content

        cleaned_pages.append(cleaned_page)

    return cleaned_pages, removed_count
