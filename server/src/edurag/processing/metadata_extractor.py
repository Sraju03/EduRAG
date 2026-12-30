
import os
import pymupdf

from datetime import datetime, timezone


def extract_pdf_metadata(
    file_path: str,
    extraction_result: dict
) -> dict:

    try:
        # File information
        file_name = os.path.basename(file_path)
        file_size = os.path.getsize(file_path)

        # Read PDF embedded metadata
        doc = pymupdf.open(file_path)

        pdf_metadata = doc.metadata or {}

        total_pages = doc.page_count

        doc.close()

        # Extraction statistics
        digital_pages = extraction_result.get(
            "digital_pages", 0
        )

        scanned_pages = extraction_result.get(
            "scanned_pages", 0
        )

        total_characters = extraction_result.get(
            "total_characters", 0
        )

        # Build metadata object
        metadata = {

            # Technical metadata
            "filename": file_name,
            "file_type": "PDF",
            "file_size": file_size,
            "file_size_mb": round(
                file_size / (1024 * 1024), 2
            ),
            "total_pages": total_pages,

            # Embedded PDF metadata
            "title": pdf_metadata.get("title"),
            "author": pdf_metadata.get("author"),
            "subject": pdf_metadata.get("subject"),
            "keywords": pdf_metadata.get("keywords"),
            "creator": pdf_metadata.get("creator"),
            "producer": pdf_metadata.get("producer"),
            "creation_date": pdf_metadata.get(
                "creationDate"
            ),
            "modification_date": pdf_metadata.get(
                "modDate"
            ),

            # Extraction metadata
            "digital_pages": digital_pages,
            "scanned_pages": scanned_pages,
            "total_characters": total_characters,
            "extraction_method": extraction_result.get(
                "extraction_method"
            ),

            # Processing information
            "processed_at": datetime.now(
                timezone.utc
            ).isoformat(),
            "processing_status": "completed"
        }

        return metadata

    except Exception as e:
        raise RuntimeError(
            f"Metadata extraction failed: {str(e)}"
        )
