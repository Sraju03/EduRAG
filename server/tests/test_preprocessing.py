from pathlib import Path

from edurag.services.preprocessing.preprocessor import preprocess_document

PROJECT_ROOT = Path(__file__).resolve().parents[1]
INPUT_DIR = PROJECT_ROOT / "data" / "processed" / "extraction"


def main():
    print("Starting preprocessing...")
    print(f"Input directory: {INPUT_DIR}")

    if not INPUT_DIR.exists():
        print("Input directory does not exist!")
        return

    json_files = list(INPUT_DIR.rglob("*.json"))

    print(f"Found {len(json_files)} JSON files.")

    if not json_files:
        print("No JSON files found.")
        return

    for file_path in json_files:
        print(f"\nProcessing: {file_path.name}")

        try:
            result = preprocess_document(file_path)

            print("Successfully preprocessed!")
            print(
                "Duplicates removed:",
                result["preprocessing"]["duplicate_blocks_removed"]
            )

        except Exception as error:
            print(f"Failed: {error}")


if __name__ == "__main__":
    main()