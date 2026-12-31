
from edurag.services.chunking.chunker import (
    process_all_documents,
)


def main():
    print("Starting document chunking...")

    process_all_documents()


if __name__ == "__main__":
    main()
