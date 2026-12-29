
from pathlib import Path
import zipfile
import xml.etree.ElementTree as ET


ALLOWED_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".xlsx",
    ".pptx",
    ".xml",
    ".png",
    ".jpg",
    ".jpeg",
    ".doc",
    ".xls",
    ".ppt",
}


def validate_extension(filename: str) -> str:
    """Check whether the uploaded file extension is supported."""

    extension = Path(filename).suffix.lower()

    if not extension:
        raise ValueError("File has no extension.")

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type: {extension}"
        )

    return extension


def validate_file_signature(
    file_path: Path,
    extension: str,
) -> None:
    """Verify that the file content matches its expected format."""

    with file_path.open("rb") as file:
        header = file.read(16)

    if extension == ".pdf":
        if not header.startswith(b"%PDF-"):
            raise ValueError("Invalid PDF file.")

    elif extension == ".png":
        if not header.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError("Invalid PNG file.")

    elif extension in {".jpg", ".jpeg"}:
        if not header.startswith(b"\xff\xd8\xff"):
            raise ValueError("Invalid JPEG file.")

    elif extension in {".doc", ".xls", ".ppt"}:
        if not header.startswith(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"):
            raise ValueError("Invalid legacy Office file.")

    elif extension == ".xml":
        try:
            ET.parse(file_path)
        except ET.ParseError as exc:
            raise ValueError("Invalid XML file.") from exc

    elif extension in {".docx", ".xlsx", ".pptx"}:
        expected_files = {
            ".docx": "word/document.xml",
            ".xlsx": "xl/workbook.xml",
            ".pptx": "ppt/presentation.xml",
        }

        try:
            with zipfile.ZipFile(file_path, "r") as archive:
                names = archive.namelist()

                if "[Content_Types].xml" not in names:
                    raise ValueError("Invalid Office document.")

                if expected_files[extension] not in names:
                    raise ValueError(
                        f"Invalid {extension} document structure."
                    )

                # Check that the archive can be read.
                bad_file = archive.testzip()

                if bad_file:
                    raise ValueError("Corrupted Office document.")

        except zipfile.BadZipFile as exc:
            raise ValueError(
                "Invalid or corrupted Office document."
            ) from exc


def validate_document(
    file_path: Path,
    filename: str,
) -> str:
    """Perform extension and content validation."""

    extension = validate_extension(filename)

    validate_file_signature(
        file_path=file_path,
        extension=extension,
    )

    return extension
