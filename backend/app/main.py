from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.core.database import Base, engine
from app.api.v1 import auth, questions, submissions, ai, learning, admin
import app.models  # noqa: F401

settings = get_settings()

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="DSA Saathi — AI-Powered DSA Learning & Placement Preparation Platform",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "dsa-saathi-api"}


app.include_router(auth.router, prefix="/api/v1")
app.include_router(questions.router, prefix="/api/v1")
app.include_router(submissions.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(learning.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
