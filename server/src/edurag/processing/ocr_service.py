
import io
import pymupdf
import pytesseract

from PIL import Image


def extract_text_with_ocr(
    page: pymupdf.Page,
    dpi: int = 300,
    language: str = "eng"
) -> str:

    try:
        # Render PDF page as image
        pix = page.get_pixmap(
            dpi=dpi,
            colorspace=pymupdf.csRGB,
            alpha=False
        )

        # Convert image bytes into PIL image
        image_bytes = pix.tobytes("png")

        image = Image.open(
            io.BytesIO(image_bytes)
        )

        # Run Tesseract OCR
        extracted_text = pytesseract.image_to_string(
            image,
            lang=language,
            config="--oem 3 --psm 3"
        )

        return extracted_text.strip()

    except pytesseract.TesseractNotFoundError:
        raise RuntimeError(
            "Tesseract OCR is not installed or not configured."
        )

    except Exception as e:
        raise RuntimeError(
            f"OCR extraction failed: {str(e)}"
        )
