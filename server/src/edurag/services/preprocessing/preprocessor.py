
import json

from pathlib import Path
from datetime import datetime, timezone

from edurag.services.preprocessing.structure_cleaner import (
    clean_pages,
    remove_repeated_headers_footers,
)

from edurag.services.preprocessing.duplicate_detector import (
    remove_consecutive_duplicates,
)

from edurag.services.preprocessing.quality_checker import (
    check_text_quality,
)


PROJECT_ROOT = Path(__file__).resolve().parents[4]

INPUT_DIR = PROJECT_ROOT / "data" / "processed" / "extraction"

OUTPUT_DIR = PROJECT_ROOT / "data" / "processed" / "preprocessing"


def preprocess_document(file_path: Path) -> dict:
    """
    Main document preprocessing pipeline.

    Input:
        Extracted document JSON.

    Processing:
        1. Unicode and whitespace normalization.
        2. Repeated header/footer removal.
        3. Consecutive duplicate detection.
        4. Extraction quality checking.

    Output:
        Cleaned structured document JSON.
    """

    # --------------------------------------------------
    # 1. Validate input file
    # --------------------------------------------------

    file_path = Path(file_path)

    if not file_path.exists():
        raise FileNotFoundError(
            f"Input document not found: {file_path}"
        )

    if file_path.suffix.lower() != ".json":
        raise ValueError(
            "Preprocessing accepts JSON files only."
        )

    # --------------------------------------------------
    # 2. Read extracted JSON
    # --------------------------------------------------

    with file_path.open("r", encoding="utf-8") as file:
        document = json.load(file)

    if not isinstance(document, dict):
        raise ValueError(
            "Invalid document JSON structure."
        )

    # --------------------------------------------------
    # 3. Extract pages from nested extraction object
    # --------------------------------------------------

    extraction = document.get("extraction")

    if not isinstance(extraction, dict):
        raise ValueError(
            "Document JSON must contain an extraction object."
        )

    pages = extraction.get("pages")

    if not isinstance(pages, list):
        raise ValueError(
            "Document extraction must contain a pages list."
        )

    if not pages:
        raise ValueError(
            "Document contains no extracted pages."
        )

    print(f"Found {len(pages)} extracted pages.")

    # --------------------------------------------------
    # 4. Normalize text and clean page structures
    # --------------------------------------------------

    cleaned_pages = clean_pages(pages)

    print("Text normalization completed.")

    # --------------------------------------------------
    # 5. Remove repeated headers and footers
    # --------------------------------------------------

    cleaned_pages = remove_repeated_headers_footers(
        cleaned_pages,
        min_occurrences=3,
    )

    print("Repeated header/footer removal completed.")

    # --------------------------------------------------
    # 6. Remove consecutive duplicate blocks
    # --------------------------------------------------

    cleaned_pages, duplicate_count = (
        remove_consecutive_duplicates(cleaned_pages)
    )

    print(
        f"Duplicate blocks removed: {duplicate_count}"
    )

    # --------------------------------------------------
    # 7. Check extraction quality
    # --------------------------------------------------

    quality_report = check_text_quality(
        cleaned_pages
    )

    print(
        f"Quality issues detected: "
        f"{quality_report['issue_count']}"
    )

    # --------------------------------------------------
    # 8. Preserve original document structure
    # --------------------------------------------------

    preprocessed_document = document.copy()

    # Preserve all original extraction metadata,
    # replacing only the pages with cleaned pages.
    preprocessed_document["extraction"] = {
        **extraction,
        "pages": cleaned_pages,
    }

    # Add preprocessing information.
    preprocessed_document["preprocessing"] = {
        "status": "completed",
        "processed_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "duplicate_blocks_removed": duplicate_count,
        "quality_report": quality_report,
    }

    # --------------------------------------------------
    # 9. Save preprocessed JSON
    # --------------------------------------------------

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    output_path = (
        OUTPUT_DIR
        / f"{file_path.stem}_cleaned.json"
    )

    with output_path.open(
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(
            preprocessed_document,
            file,
            ensure_ascii=False,
            indent=4,
        )

    print("\nPreprocessing completed successfully.")
    print(f"Output saved to: {output_path}")

    return preprocessed_document
