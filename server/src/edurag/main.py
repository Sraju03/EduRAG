
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from edurag.database.connection import mongodb
from edurag.api.routes.documents import router as documents_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application startup and shutdown."""

    # Startup: Connect to MongoDB
    await mongodb.connect()

    try:
        yield

    finally:
        # Shutdown: Close MongoDB connection
        await mongodb.close()


app = FastAPI(
    title="EduRAG API",
    description="AI-powered educational document management and RAG system",
    version="1.0.0",
    lifespan=lifespan,
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



@app.get("/health", tags=["Health"])
async def health_check():
    """Check whether the API is running."""

    return {
        "status": "running",
        "application": "EduRAG",
    }


@app.get("/health/database", tags=["Health"])
async def database_health():
    """Check MongoDB connectivity."""

    database = mongodb.get_database()

    await database.command("ping")

    return {
        "status": "connected",
        "database": database.name,
    }


# Register API routers
app.include_router(documents_router)
