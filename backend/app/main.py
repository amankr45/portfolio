"""
Portfolio API
"""

from contextlib import asynccontextmanager
from pathlib import Path
import re

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.responses import Response
from starlette.types import Scope

from app.core.config import (
    SEED_DATABASE_ON_STARTUP,
)
from app.core.upload_config import (
    ALLOWED_IMAGE_EXTENSIONS,
    MAX_UPLOAD_REQUEST_BODY_SIZE,
)
from app.middleware.upload_size_limit import (
    UploadSizeLimitMiddleware,
)
from app.api.achievement import (
    router as achievement_router,
)
from app.api.auth import (
    router as auth_router,
)
from app.api.certificate import (
    router as certificate_router,
)
from app.api.contact import (
    router as contact_router,
)
from app.api.education import (
    router as education_router,
)
from app.api.experience import (
    router as experience_router,
)
from app.api.personal_info import (
    router as personal_info_router,
)
from app.api.portfolio import (
    router as portfolio_router,
)
from app.api.project import (
    router as project_router,
)
from app.api.skill import (
    router as skill_router,
)
from app.api.skill_category import (
    router as skill_category_router,
)
from app.api.social_link import (
    router as social_link_router,
)
from app.api.upload import (
    router as upload_router,
)
from app.exception.handlers import (
    register_exception_handlers,
)
from app.startup.startup import (
    run_startup_tasks,
)


@asynccontextmanager
async def lifespan(
    app: FastAPI,
):
    """
    Execute application startup and shutdown tasks.
    """

    if SEED_DATABASE_ON_STARTUP:
        run_startup_tasks()

    yield


app = FastAPI(
    title="Aman Kumar Portfolio API",
    description="Backend API powering my personal portfolio website.",
    version="1.0.0",
    contact={
        "name": "Aman Kumar",
        "email": "amankrpes@gmail.com",
    },
    license_info={
        "name": "MIT",
    },
    lifespan=lifespan,
)

register_exception_handlers(app)

app.add_middleware(
    UploadSizeLimitMiddleware,
    max_body_size=MAX_UPLOAD_REQUEST_BODY_SIZE,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UUID_HEX_STEM_PATTERN = re.compile(r"^[0-9a-f]{32}$")


class HardenedStaticFiles(StaticFiles):
    """
    StaticFiles mount that attaches defensive and cache headers to uploaded files.
    """

    async def get_response(
        self,
        path: str,
        scope: Scope,
    ) -> Response:
        response = await super().get_response(path, scope)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; sandbox"
        )
        file_path = Path(path)
        extension = file_path.suffix.lower()
        if extension not in ALLOWED_IMAGE_EXTENSIONS:
            response.headers["Content-Disposition"] = "attachment"
        if response.status_code == 200:
            if UUID_HEX_STEM_PATTERN.fullmatch(file_path.stem):
                response.headers["Cache-Control"] = (
                    "public, max-age=31536000, immutable"
                )
            else:
                response.headers["Cache-Control"] = "public, max-age=3600"
        return response


app.mount(
    "/uploads",
    HardenedStaticFiles(directory="uploads"),
    name="uploads",
)

app.include_router(auth_router)
app.include_router(contact_router)
app.include_router(personal_info_router)
app.include_router(project_router)
app.include_router(skill_category_router)
app.include_router(skill_router)
app.include_router(experience_router)
app.include_router(education_router)
app.include_router(certificate_router)
app.include_router(social_link_router)
app.include_router(achievement_router)
app.include_router(upload_router)
app.include_router(portfolio_router)


@app.get("/")
def home():
    """
    Health check endpoint.
    """

    return {
        "message": "Portfolio API is running 🚀",
    }
