
import os
import pymupdf


def validate_pdf(
    file_path: str,
    max_size_mb: int = 50,
    max_pages: int = 500
) -> dict:

    # 1. Check file existence
    if not os.path.exists(file_path):
        raise FileNotFoundError(
            f"PDF file not found: {file_path}"
        )

    # 2. Check extension
    if not file_path.lower().endswith(".pdf"):
        raise ValueError("Only PDF files are supported.")

    # 3. Check file size
    file_size = os.path.getsize(file_path)

    if file_size == 0:
        raise ValueError("Uploaded PDF is empty.")

    max_size_bytes = max_size_mb * 1024 * 1024

    if file_size > max_size_bytes:
        raise ValueError(
            f"PDF exceeds maximum size of {max_size_mb} MB."
        )

    # 4. Check PDF signature
    with open(file_path, "rb") as file:
        header = file.read(1024)

    if b"%PDF-" not in header:
        raise ValueError("Invalid PDF file signature.")

    # 5. Try opening the PDF
    try:
        doc = pymupdf.open(file_path)

        if doc.needs_pass:
            doc.close()
            raise ValueError(
                "Password-protected PDFs are not supported."
            )

        total_pages = doc.page_count

        if total_pages == 0:
            doc.close()
            raise ValueError("PDF contains no pages.")

        if total_pages > max_pages:
            doc.close()
            raise ValueError(
                f"PDF exceeds maximum of {max_pages} pages."
            )

        metadata = doc.metadata or {}

        doc.close()

        return {
            "valid": True,
            "file_name": os.path.basename(file_path),
            "file_size": file_size,
            "total_pages": total_pages,
            "status": "validated"
        }

    except ValueError:
        raise

    except Exception as e:
        raise ValueError(
            f"Unable to read PDF: {str(e)}"
        )
