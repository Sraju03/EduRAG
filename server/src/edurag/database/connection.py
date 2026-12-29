
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from edurag.core.config import settings


# Collections required by EduRAG
COLLECTIONS = [
    "users",
    "documents",
    "document_chunks",
    "conversations",
    "messages",
]


class MongoDB:
    def __init__(self):
        self.client: AsyncMongoClient | None = None
        self.database: AsyncDatabase | None = None

    async def connect(self) -> None:
        """Connect to MongoDB and initialize collections."""

        try:
            self.client = AsyncMongoClient(settings.MONGODB_URI)

            # Verify MongoDB connection
            await self.client.admin.command("ping")

            # Select the configured database
            self.database = self.client[settings.MONGODB_DATABASE]

            print(
                f"MongoDB connected successfully: "
                f"{settings.MONGODB_DATABASE}"
            )

            # Create required collections
            await self.create_collections()

        except Exception:
            if self.client is not None:
                await self.client.close()

            self.client = None
            self.database = None
            raise

    async def create_collections(self) -> None:
        """Create missing collections without affecting existing ones."""

        if self.database is None:
            raise RuntimeError("MongoDB is not connected.")

        existing_collections = set(
            await self.database.list_collection_names()
        )

        for collection_name in COLLECTIONS:

            if collection_name in existing_collections:
                print(f"[EXISTS] {collection_name}")

            else:
                await self.database.create_collection(collection_name)
                print(f"[CREATED] {collection_name}")

    async def get_database(self) -> AsyncDatabase:
        """Return the connected MongoDB database."""

        if self.database is None:
            raise RuntimeError("MongoDB is not connected.")

        return self.database

    async def close(self) -> None:
        """Close MongoDB connection."""

        if self.client is not None:
            await self.client.close()

            self.client = None
            self.database = None

            print("MongoDB connection closed.")


# Global MongoDB instance
mongodb = MongoDB()
