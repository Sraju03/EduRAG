
import re
import unicodedata


def normalize_unicode(text: str) -> str:
    """
    Normalize Unicode characters while preserving
    meaningful language characters.
    """

    text = unicodedata.normalize("NFC", text)

    # Remove invalid control characters.
    # Preserve tabs and line breaks for later cleanup.
    text = "".join(
        char
        for char in text
        if unicodedata.category(char) != "Cc"
        or char in "\n\t\r"
    )

    return text


def normalize_line_endings(text: str) -> str:
    """Standardize line endings."""

    return text.replace("\r\n", "\n").replace("\r", "\n")


def normalize_whitespace(text: str) -> str:
    """
    Remove unnecessary spaces and excessive blank lines.
    Preserve paragraph boundaries.
    """

    text = re.sub(r"[ \t]+", " ", text)

    text = re.sub(
        r" *\n *",
        "\n",
        text
    )

    text = re.sub(
        r"\n{3,}",
        "\n\n",
        text
    )

    return text.strip()


def normalize_text(text: str) -> str:
    """Apply all basic text normalization operations."""

    if not isinstance(text, str):
        return ""

    text = normalize_unicode(text)

    text = normalize_line_endings(text)

    text = normalize_whitespace(text)

    return text
