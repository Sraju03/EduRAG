
import re

from dataclasses import dataclass, field

from edurag.services.chunking.token_utils import TokenCounter


@dataclass
class ChunkContent:
    text: str
    page_number: int
    content_type: str


@dataclass
class ChunkBuilder:
    heading: str = ""
    blocks: list[ChunkContent] = field(default_factory=list)
    token_count: int = 0


class StructureChunker:
    """
    Structure-aware document chunking.

    Preserves:
        - Headings
        - Paragraphs
        - Lists
        - Tables
        - Page numbers
    """

    def __init__(
        self,
        chunk_size: int = 500,
        chunk_overlap: int = 75,
        encoding_name: str = "cl100k_base",
    ):

        if chunk_size <= 0:
            raise ValueError("chunk_size must be positive")

        if chunk_overlap < 0 or chunk_overlap >= chunk_size:
            raise ValueError(
                "chunk_overlap must be smaller than chunk_size"
            )

        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

        self.tokenizer = TokenCounter(encoding_name)

    # --------------------------------------------------
    # Convert structured blocks to readable text
    # --------------------------------------------------

    def block_to_text(self, block: dict) -> str:

        block_type = block.get("type", "paragraph")

        if block_type in {"heading", "paragraph"}:

            return str(block.get("text", "")).strip()

        elif block_type == "list":

            items = block.get("items", [])

            return "\n".join(
                f"- {item}"
                for item in items
                if str(item).strip()
            )

        elif block_type == "table":

            headers = block.get("headers", [])
            rows = block.get("rows", [])

            lines = []

            if headers:
                lines.append(
                    " | ".join(str(cell) for cell in headers)
                )

            for row in rows:
                lines.append(
                    " | ".join(str(cell) for cell in row)
                )

            return "\n".join(lines)

        return str(block.get("text", "")).strip()

    # --------------------------------------------------
    # Split oversized blocks
    # --------------------------------------------------

    def split_large_text(self, text: str) -> list[str]:
        """
        Prefer sentence boundaries.

        If a single sentence exceeds the chunk limit,
        split it using token windows.
        """

        sentences = re.split(
            r"(?<=[.!?])\s+",
            text.strip()
        )

        chunks = []
        current = ""

        for sentence in sentences:

            sentence = sentence.strip()

            if not sentence:
                continue

            candidate = (
                f"{current} {sentence}".strip()
            )

            if self.tokenizer.count(candidate) <= self.chunk_size:

                current = candidate

            else:

                if current:
                    chunks.append(current)

                if self.tokenizer.count(sentence) <= self.chunk_size:

                    current = sentence

                else:

                    chunks.extend(
                        self.tokenizer.split_tokens(
                            sentence,
                            self.chunk_size,
                            self.chunk_overlap,
                        )
                    )

                    current = ""

        if current:
            chunks.append(current)

        return chunks

    # --------------------------------------------------
    # Build final chunk text
    # --------------------------------------------------

    def render_chunk(
        self,
        heading: str,
        blocks: list[ChunkContent],
    ) -> str:

        content = "\n\n".join(
            block.text
            for block in blocks
            if block.text.strip()
        )

        if heading:
            return f"{heading}\n\n{content}".strip()

        return content.strip()

    # --------------------------------------------------
    # Main chunking method
    # --------------------------------------------------

    def chunk_pages(self, pages: list) -> list[dict]:
        """
        Process pages and create structure-aware chunks.
        """

        chunks = []

        current = ChunkBuilder()

        chunk_index = 0

        def flush():

            nonlocal current, chunk_index

            if not current.blocks:
                return

            content = self.render_chunk(
                current.heading,
                current.blocks,
            )

            if not content:
                current = ChunkBuilder(
                    heading=current.heading
                )
                return

            page_numbers = [
                block.page_number
                for block in current.blocks
            ]

            content_types = list(dict.fromkeys(
                block.content_type
                for block in current.blocks
            ))

            chunks.append({
                "chunk_index": chunk_index,
                "content": content,
                "token_count": self.tokenizer.count(content),
                "metadata": {
                    "page_start": min(page_numbers),
                    "page_end": max(page_numbers),
                    "heading": current.heading,
                    "content_types": content_types,
                },
            })

            chunk_index += 1

            current = ChunkBuilder(
                heading=current.heading
            )

        for page_index, page in enumerate(pages):

            if not isinstance(page, dict):
                continue

            page_number = page.get(
                "page_number",
                page_index + 1,
            )

            content_blocks = page.get("content", [])

            if not isinstance(content_blocks, list):
                continue

            for block in content_blocks:

                if not isinstance(block, dict):
                    continue

                block_type = block.get(
                    "type",
                    "paragraph",
                )

                text = self.block_to_text(block)

                if not text.strip():
                    continue

                # --------------------------------------
                # Heading handling
                # --------------------------------------

                if block_type == "heading":

                    flush()

                    current.heading = text

                    continue

                # --------------------------------------
                # Normal block handling
                # --------------------------------------

                block_tokens = self.tokenizer.count(text)

                if block_tokens > self.chunk_size:

                    flush()

                    smaller_parts = self.split_large_text(
                        text
                    )

                    for part in smaller_parts:

                        part_block = ChunkContent(
                            text=part,
                            page_number=page_number,
                            content_type=block_type,
                        )

                        current.blocks.append(part_block)

                        current.token_count = (
                            self.tokenizer.count(
                                self.render_chunk(
                                    current.heading,
                                    current.blocks,
                                )
                            )
                        )

                        flush()

                    continue

                new_block = ChunkContent(
                    text=text,
                    page_number=page_number,
                    content_type=block_type,
                )

                candidate_blocks = (
                    current.blocks + [new_block]
                )

                candidate_text = self.render_chunk(
                    current.heading,
                    candidate_blocks,
                )

                candidate_tokens = self.tokenizer.count(
                    candidate_text
                )

                if (
                    current.blocks
                    and candidate_tokens > self.chunk_size
                ):

                    flush()

                current.blocks.append(new_block)

                current.token_count = self.tokenizer.count(
                    self.render_chunk(
                        current.heading,
                        current.blocks,
                    )
                )

        # Flush final chunk
        flush()

        return chunks
