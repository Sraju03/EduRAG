
import pymupdf

from edurag.processing.ocr_service import (
    extract_text_with_ocr
)

def extract_pdf_content(
    file_path: str,
    min_text_length: int = 30,
    ocr_dpi: int = 300,
    ocr_language: str = "eng"
) -> dict:

    try:
        doc = pymupdf.open(file_path)

        if doc.needs_pass:
            doc.close()
            raise ValueError("PDF is password protected.")

        extracted_pages = []

        digital_pages = 0
        scanned_pages = 0
        total_characters = 0

        for page_index in range(doc.page_count):

            page = doc.load_page(page_index)

            # STEP 1: Extract digital text
            digital_text = page.get_text("text").strip()

            # STEP 2: Determine whether OCR is required
            if len(digital_text) < min_text_length:

                # Scanned page or insufficient digital text
                ocr_text = extract_text_with_ocr(
                    page=page,
                    dpi=ocr_dpi,
                    language=ocr_language
                )

                # Keep OCR output if it contains usable text.
                # Otherwise preserve the original extraction.
                if ocr_text.strip():
                    final_text = ocr_text.strip()
                else:
                    final_text = digital_text

                extraction_method = "ocr"
                scanned_pages += 1

            else:
                final_text = digital_text
                extraction_method = "pymupdf"
                digital_pages += 1

            total_characters += len(final_text)

            # STEP 3: Store individual page results
            extracted_pages.append({
                "page_number": page_index + 1,
                "text": final_text,
                "extraction_method": extraction_method,
                "character_count": len(final_text)
            })

        total_pages = doc.page_count

        doc.close()

        # STEP 4: Return combined extraction results
        return {
            "total_pages": total_pages,
            "digital_pages": digital_pages,
            "scanned_pages": scanned_pages,
            "total_characters": total_characters,
            "extraction_method": (
                "hybrid"
                if digital_pages > 0 and scanned_pages > 0
                else "ocr"
                if scanned_pages > 0
                else "pymupdf"
            ),
            "pages": extracted_pages,
            "status": "completed"
        }

    except Exception as e:
        raise RuntimeError(
            f"PDF text extraction failed: {str(e)}"
        )
