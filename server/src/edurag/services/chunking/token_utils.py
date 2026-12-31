
import tiktoken


class TokenCounter:
    """
    Token counting and token-based text splitting.

    Uses the cl100k_base tokenizer.
    """

    def __init__(self, encoding_name: str = "cl100k_base"):
        self.encoding = tiktoken.get_encoding(encoding_name)

    def count(self, text: str) -> int:
        """Return the number of tokens in text."""

        return len(
            self.encoding.encode(text)
        )

    def encode(self, text: str) -> list[int]:
        """Convert text into token IDs."""

        return self.encoding.encode(text)

    def decode(self, tokens: list[int]) -> str:
        """Convert token IDs back into text."""

        return self.encoding.decode(tokens)

    def split_tokens(
        self,
        text: str,
        chunk_size: int,
        overlap: int,
    ) -> list[str]:
        """
        Split text into token-based windows.

        Overlap preserves context between adjacent chunks.
        """

        if chunk_size <= 0:
            raise ValueError("chunk_size must be greater than zero")

        if overlap < 0 or overlap >= chunk_size:
            raise ValueError(
                "overlap must be >= 0 and smaller than chunk_size"
            )

        tokens = self.encode(text)

        if not tokens:
            return []

        chunks = []

        step = chunk_size - overlap

        for start in range(0, len(tokens), step):

            token_window = tokens[start:start + chunk_size]

            if not token_window:
                break

            chunks.append(
                self.decode(token_window)
            )

            if start + chunk_size >= len(tokens):
                break

        return chunks
