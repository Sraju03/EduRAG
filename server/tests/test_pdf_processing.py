
import sys

import json

from pathlib import Path

# --------------------------------------------------
# 1. PROJECT CONFIGURATION
# --------------------------------------------------

# Project root / server directory
PROJECT_ROOT = Path(__file__).resolve().parents[1]

# Add server directory to Python module search path
sys.path.insert(0, str(PROJECT_ROOT))


# --------------------------------------------------
# 2. IMPORT PDF PROCESSING SERVICES
# --------------------------------------------------

from edurag.processing.pdf_validator import validate_pdf

from edurag.processing.pdf_extractor import extract_pdf_content

from edurag.processing.metadata_extractor import extract_pdf_metadata


# --------------------------------------------------
# 3. RAW DOCUMENT DIRECTORY
# --------------------------------------------------

RAW_FOLDER = PROJECT_ROOT / "data" / "raw"


# --------------------------------------------------
# 4. PDF PROCESSING FUNCTION
# --------------------------------------------------

def process_pdf(file_path: Path) -> dict:
    """
    Validate a PDF, extract its text using hybrid extraction,
    and retrieve its metadata.

    Args:
        file_path: Path of the uploaded PDF.

    Returns:
        Dictionary containing validation, extraction,
        and metadata results.
    """

    file_path = Path(file_path).resolve()

    if not file_path.exists():
        raise FileNotFoundError(
            f"PDF file not found: {file_path}"
        )

    if not file_path.is_file():
        raise ValueError(
            f"Provided path is not a file: {file_path}"
        )

    if file_path.suffix.lower() != ".pdf":
        raise ValueError(
            f"Unsupported file format: {file_path.suffix}"
        )

    print("\n" + "=" * 60)
    print(f"PROCESSING PDF: {file_path.name}")
    print("=" * 60)

    # STEP 1: PDF VALIDATION

    print("\n[1/3] Validating PDF...")

    validation = validate_pdf(str(file_path))

    print("Validation successful!")
    print("Total pages:", validation["total_pages"])
    print("File size:", validation["file_size"], "bytes")

    # STEP 2: HYBRID TEXT EXTRACTION

    print("\n[2/3] Extracting PDF content...")

    extraction = extract_pdf_content(str(file_path))

    print("Extraction successful!")
    print("Total pages:", extraction["total_pages"])
    print("Digital pages:", extraction["digital_pages"])
    print("Scanned pages:", extraction["scanned_pages"])
    print("Total characters:", extraction["total_characters"])
    print("Extraction method:", extraction["extraction_method"])

    # STEP 3: METADATA EXTRACTION

    print("\n[3/3] Extracting PDF metadata...")

    metadata = extract_pdf_metadata(
        str(file_path),
        extraction
    )

    print("Metadata extraction successful!")

    # FINAL RESULT

    result = {
        "filename": file_path.name,
        "file_path": str(file_path),
        "validation": validation,
        "extraction": extraction,
        "metadata": metadata
    }

    print("\nPDF processing completed successfully!")

    return result


# --------------------------------------------------
# 5. PROCESS ALL UPLOADED PDF DOCUMENTS
# --------------------------------------------------


def process_all_pdfs():

    results = []

    RAW_FOLDER = PROJECT_ROOT / "data" / "raw"
    PROCESSED_FOLDER = PROJECT_ROOT / "data" / "processed"

    PROCESSED_FOLDER.mkdir(parents=True, exist_ok=True)

    pdf_files = sorted(
        file for file in RAW_FOLDER.iterdir()
        if file.is_file() and file.suffix.lower() == ".pdf"
    )

    for pdf_file in pdf_files:

        output_file = (
            PROCESSED_FOLDER / f"{pdf_file.stem}_extracted.json"
        )

        # Skip already processed PDFs
        if output_file.exists():
            print(f"Skipping already processed: {pdf_file.name}")
            continue

        print(f"Processing: {pdf_file.name}")

        try:
            result = process_pdf(pdf_file)

            if result.get("status") != "failed":
                results.append(result)
            else:
                print(f"Failed: {pdf_file.name}")

        except Exception as error:
            print(f"Error processing {pdf_file.name}: {error}")

    return results


# --------------------------------------------------
# 6. VISIBLE THE DOC CONTENT
# --------------------------------------------------

def display_extracted_content(results: list):
    """
    Display the extracted text from all processed PDFs.
    """

    for result in results:

        if result.get("status") == "failed":
            continue

        print("\n" + "=" * 80)
        print(f"DOCUMENT: {result['filename']}")
        print("=" * 80)

        extraction = result["extraction"]

        for page in extraction["pages"]:

            print("\n" + "-" * 80)

            print(
                f"PAGE {page['page_number']} "
                f"| METHOD: {page['extraction_method']}"
            )

            print("-" * 80)

            text = page.get("text", "")

            if text:
                print(text)
            else:
                print("[No text extracted from this page]")


# --------------------------------------------------
# 7.SAVE EXTRACED CONTENT AS JSON
# --------------------------------------------------

def save_extracted_content(results: list):

    output_folder = PROJECT_ROOT / "data" / "processed" / "extraction"

    output_folder.mkdir(
        parents=True,
        exist_ok=True
    )

    for result in results:

        if result.get("status") == "failed":
            continue

        filename = Path(result["filename"]).stem

        output_path = output_folder / f"{filename}_extracted.json"

        with open(output_path, "w", encoding="utf-8") as file:

            json.dump(
                result,
                file,
                indent=4,
                ensure_ascii=False
            )

        print(f"Extracted content saved: {output_path}")


# --------------------------------------------------
# 7. MAIN EXECUTION
# --------------------------------------------------

def main():

    try:

        results = process_all_pdfs()

        # Display extracted text
        print("\n\nEXTRACTED DOCUMENT CONTENT")

        display_extracted_content(results)

        save_extracted_content(results)

        print("\nProcessing pipeline finished.")

        return results

    except Exception as error:

        print(f"\nPipeline error: {error}")

        raise

if __name__ == "__main__":
    main()
