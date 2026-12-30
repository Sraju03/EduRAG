
import hashlib
import uuid

from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException
from pymongo.errors import PyMongoError

from edurag.database.connection import mongodb
from edurag.services.file_validation import validate_document


router = APIRouter(
    prefix="/api/documents",
    tags=["Documents"],
)

# Project root / data / raw
PROJECT_ROOT = Path(__file__).resolve().parents[4]
STORAGE_DIR = PROJECT_ROOT / "data" / "raw"

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB
CHUNK_SIZE = 1024 * 1024  # 1 MB


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...)
):
    temporary_path = None
    final_path = None

    try:
        # 1. Validate filename
        if not file.filename:
            raise HTTPException(
                status_code=400,
                detail="Filename is required.",
            )

        original_filename = Path(
            file.filename.replace("\\", "/")
        ).name

        extension = Path(original_filename).suffix.lower()

        # 2. Prepare storage
        STORAGE_DIR.mkdir(
            parents=True,
            exist_ok=True,
        )

        document_id = f"doc_{uuid.uuid4().hex}"

        temporary_path = STORAGE_DIR / f"{document_id}.part"

        final_filename = f"{document_id}{extension}"
        final_path = STORAGE_DIR / final_filename

        # 3. Stream file to temporary storage
        file_size = 0
        checksum = hashlib.sha256()

        with temporary_path.open("wb") as buffer:

            while True:
                chunk = await file.read(CHUNK_SIZE)

                if not chunk:
                    break

                file_size += len(chunk)

                if file_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="File exceeds the 20 MB limit.",
                    )

                checksum.update(chunk)
                buffer.write(chunk)

        if file_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty.",
            )

        # 4. Validate actual document content
        try:
            extension = validate_document(
                file_path=temporary_path,
                filename=original_filename,
            )

        except ValueError as exc:
            raise HTTPException(
                status_code=400,
                detail=str(exc),
            ) from exc

        # 5. Move file to permanent storage
        # Use the validated extension
        final_filename = f"{document_id}{extension}"
        final_path = STORAGE_DIR / final_filename

        temporary_path.replace(final_path)
        temporary_path = None

        # 6. Prepare MongoDB record
        now = datetime.now(timezone.utc)

        document_record = {
            "document_id": document_id,
            "filename": final_filename,
            "original_filename": original_filename,
            "file_extension": extension,
            "content_type": file.content_type,
            "file_size": file_size,
            "storage_path": str(
                final_path.relative_to(PROJECT_ROOT)
            ),
            "checksum": checksum.hexdigest(),
            "status": "uploaded",
            "processing_stage": "pending",
            "created_at": now,
            "updated_at": now,
        }

        # 7. Save metadata in MongoDB
        database = await mongodb.get_database()

        result = await database.documents.insert_one(
            document_record
        )

        # 8. Return frontend-compatible response
        return {
            "message": "Document uploaded successfully.",
            "document": {
                "id": document_id,
                "name": original_filename,
                "size": file_size,
                "uploadedAt": int(
                    now.timestamp() * 1000
                ),
            },
        }

    except HTTPException:
        raise

    except PyMongoError as exc:

        if final_path and final_path.exists():
            final_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="Could not save document metadata.",
        ) from exc

    except OSError as exc:

        if final_path and final_path.exists():
            final_path.unlink()

        raise HTTPException(
            status_code=500,
            detail="File storage operation failed.",
        ) from exc

    finally:

        if temporary_path and temporary_path.exists():
            temporary_path.unlink()

        await file.close()
