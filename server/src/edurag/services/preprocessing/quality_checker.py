
def check_text_quality(pages: list) -> dict:
    """
    Identify suspicious extraction output.

    Does not modify or delete document content.
    """

    issues = []

    total_blocks = 0
    empty_blocks = 0
    suspicious_blocks = 0

    for page in pages:

        page_number = page.get("page_number")

        for block in page.get("content", []):

            total_blocks += 1

            text = block.get("text", "")

            if block.get("type") == "list":
                text = " ".join(
                    block.get("items", [])
                )

            elif block.get("type") == "table":
                text = str(block.get("rows", []))

            if not isinstance(text, str):
                text = str(text)

            if not text.strip():

                empty_blocks += 1

                issues.append({
                    "page": page_number,
                    "type": "empty_block",
                    "message": "Empty content block detected."
                })

                continue

            if "\ufffd" in text:

                suspicious_blocks += 1

                issues.append({
                    "page": page_number,
                    "type": "replacement_character",
                    "message": "Possible Unicode extraction corruption."
                })

            replacement_ratio = (
                text.count("\ufffd") / max(len(text), 1)
            )

            if replacement_ratio > 0.05:

                issues.append({
                    "page": page_number,
                    "type": "high_corruption",
                    "message": "High proportion of replacement characters."
                })

            if len(text) > 50000:

                issues.append({
                    "page": page_number,
                    "type": "oversized_block",
                    "message": "Unusually large content block detected."
                })

    return {
        "total_blocks": total_blocks,
        "empty_blocks": empty_blocks,
        "suspicious_blocks": suspicious_blocks,
        "issue_count": len(issues),
        "issues": issues,
    }
