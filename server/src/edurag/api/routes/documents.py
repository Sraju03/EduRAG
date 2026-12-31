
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



@router.get("/")
async def get_documents():
    try:
        # 1. Get MongoDB database
        database = await mongodb.get_database()

        # 2. Fetch all documents from MongoDB
        cursor = database.documents.find(
            {},
            {
                "_id": 0,  # Exclude MongoDB ObjectId
            }
        ).sort("created_at", -1)

        documents = await cursor.to_list(length=None)

        # 3. Format documents for frontend
        response = []

        for doc in documents:
            response.append({
                "id": doc["document_id"],
                "name": doc["original_filename"],
                "size": doc["file_size"],
                "uploadedAt": int(
                    doc["created_at"].timestamp() * 1000
                ),
                "status": doc["status"],
                "processingStage": doc["processing_stage"],
            })

        return {
            "documents": response,
            "total": len(response),
        }

    except PyMongoError as exc:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve documents.",
        ) from exc



@router.delete("/{document_id}")
async def delete_document(document_id: str):
    try:
        # 1. Get database
        database = await mongodb.get_database()

        # 2. Find document in MongoDB
        document = await database.documents.find_one(
            {"document_id": document_id}
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Document not found.",
            )

        # 3. Get file path
        file_path = PROJECT_ROOT / document["storage_path"]

        # 4. Delete metadata from MongoDB
        await database.documents.delete_one(
            {"document_id": document_id}
        )

        # 5. Delete actual file from storage
        if file_path.exists():
            file_path.unlink()

        return {
            "message": "Document deleted successfully.",
            "document_id": document_id,
        }

    except HTTPException:
        raise

    except PyMongoError as exc:
        raise HTTPException(
            status_code=500,
            detail="Could not delete document from database.",
        ) from exc

    except OSError as exc:
        raise HTTPException(
            status_code=500,
            detail="Could not delete document from storage.",
        ) from exc

# -------------------------------DELETE ALL DOCUMENT FROM DB AND DATA/RAW-----------------------------

@router.delete("/")
async def delete_all_documents():
    try:
        # 1. Get database
        database = await mongodb.get_database()

        # 2. Retrieve all document records
        cursor = database.documents.find(
            {},
            {"storage_path": 1}
        )

        documents = await cursor.to_list(length=None)

        # 3. Delete physical files
        for document in documents:

            storage_path = document.get("storage_path")

            if storage_path:
                file_path = PROJECT_ROOT / storage_path

                if file_path.exists():
                    file_path.unlink()

        # 4. Delete all records from MongoDB
        result = await database.documents.delete_many({})

        return {
            "message": "All documents deleted successfully.",
            "deleted_count": result.deleted_count,
        }

    except PyMongoError as exc:
        raise HTTPException(
            status_code=500,
            detail="Could not delete documents from database.",
        ) from exc

    except OSError as exc:
        raise HTTPException(
            status_code=500,
            detail="Could not delete documents from storage.",
        ) from exc
