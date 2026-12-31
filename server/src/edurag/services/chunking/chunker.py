
import json

from pathlib import Path
from datetime import datetime, timezone

from edurag.services.chunking.structure_chunker import (
    StructureChunker,
)


PROJECT_ROOT = Path(__file__).resolve().parents[4]

INPUT_DIR = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "preprocessing"
)

OUTPUT_DIR = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "chunks"
)


class DocumentChunker:
    """
    Main document chunking pipeline.
    """

    def __init__(
        self,
        chunk_size: int = 500,
        chunk_overlap: int = 75,
        encoding_name: str = "cl100k_base",
    ):

        self.structure_chunker = StructureChunker(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            encoding_name=encoding_name,
        )

    def chunk_document(self, file_path: Path) -> dict:
        """
        Read a preprocessed JSON document,
        generate chunks and save the result.
        """

        file_path = Path(file_path)

        if not file_path.exists():
            raise FileNotFoundError(
                f"Document not found: {file_path}"
            )

        with file_path.open(
            "r",
            encoding="utf-8",
        ) as file:
            document = json.load(file)

        if not isinstance(document, dict):
            raise ValueError(
                "Invalid preprocessed document."
            )

        # ------------------------------------------
        # Validate preprocessing status
        # ------------------------------------------

        preprocessing = document.get(
            "preprocessing",
            {},
        )

        if preprocessing.get("status") != "completed":
            raise ValueError(
                "Document has not completed preprocessing."
            )

        # ------------------------------------------
        # Get extracted pages
        # ------------------------------------------

        extraction = document.get("extraction", {})

        if not isinstance(extraction, dict):
            raise ValueError(
                "Invalid extraction structure."
            )

        pages = extraction.get("pages")

        if not isinstance(pages, list) or not pages:
            raise ValueError(
                "Document contains no pages to chunk."
            )

        # ------------------------------------------
        # Get document metadata
        # ------------------------------------------

        filename = document.get(
            "filename",
            file_path.name,
        )

        metadata = document.get("metadata", {})

        document_id = document.get("document_id")

        if not document_id:
            document_id = metadata.get("document_id")

        if not document_id:
            # Fallback to the source filename stem.
            document_id = file_path.stem.replace(
                "_cleaned",
                "",
            )

        # ------------------------------------------
        # Generate structure-aware chunks
        # ------------------------------------------

        generated_chunks = (
            self.structure_chunker.chunk_pages(pages)
        )

        # ------------------------------------------
        # Attach document-level metadata
        # ------------------------------------------

        final_chunks = []

        for chunk in generated_chunks:

            chunk_index = chunk["chunk_index"]

            final_chunks.append({
                "chunk_id": (
                    f"{document_id}_chunk_"
                    f"{chunk_index:04d}"
                ),
                "document_id": document_id,
                "filename": filename,
                "chunk_index": chunk_index,
                "content": chunk["content"],
                "token_count": chunk["token_count"],
                "metadata": {
                    **chunk["metadata"],
                    "source_file": filename,
                },
            })

        # ------------------------------------------
        # Prepare output document
        # ------------------------------------------

        chunked_document = {
            "document_id": document_id,
            "filename": filename,
            "chunking": {
                "status": "completed",
                "processed_at": datetime.now(
                    timezone.utc
                ).isoformat(),
                "chunk_size": (
                    self.structure_chunker.chunk_size
                ),
                "chunk_overlap": (
                    self.structure_chunker.chunk_overlap
                ),
                "tokenizer": "cl100k_base",
                "total_chunks": len(final_chunks),
            },
            "chunks": final_chunks,
        }

        # ------------------------------------------
        # Save chunked JSON
        # ------------------------------------------

        OUTPUT_DIR.mkdir(
            parents=True,
            exist_ok=True,
        )

        output_path = (
            OUTPUT_DIR
            / f"{document_id}_chunks.json"
        )

        with output_path.open(
            "w",
            encoding="utf-8",
        ) as file:

            json.dump(
                chunked_document,
                file,
                ensure_ascii=False,
                indent=4,
            )

        print("\nChunking completed successfully.")
        print(f"Document ID: {document_id}")
        print(f"Total chunks: {len(final_chunks)}")
        print(f"Output: {output_path}")

        return chunked_document


def chunk_document(file_path: Path) -> dict:
    """
    Convenient public function for processing one file.
    """

    chunker = DocumentChunker(
        chunk_size=500,
        chunk_overlap=75,
    )

    return chunker.chunk_document(file_path)


def process_all_documents() -> None:
    """
    Process all preprocessed JSON files.

    Generated chunk files are stored separately,
    so they are not picked up as input.
    """

    if not INPUT_DIR.exists():
        print(f"Input directory not found: {INPUT_DIR}")
        return

    files = sorted(INPUT_DIR.glob("*.json"))

    if not files:
        print("No preprocessed JSON files found.")
        return

    print(f"Found {len(files)} documents.")

    for file_path in files:

        print(f"\nProcessing: {file_path.name}")

        try:
            chunk_document(file_path)

        except Exception as error:
            print(
                f"Failed to chunk {file_path.name}: {error}"
            )
