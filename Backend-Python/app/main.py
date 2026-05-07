"""FastAPI bootstrap — port of server/src/main.ts."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.admin.router import router as admin_router
from app.agent.router import router as agent_router
from app.ai.router import router as ai_router
from app.applications.router import router as applications_router
from app.auth.router import router as auth_router
from app.claims.router import router as claims_router
from app.common.rate_limit import limiter
from app.config import settings
from app.exceptions import install_exception_handlers
from app.health.router import router as health_router
from app.manager.router import router as manager_router
from app.medical.router import router as medical_router
from app.ops.router import router as ops_router
from app.plans.router import router as plans_router
from app.underwriter.router import router as underwriter_router
from app.regulator.router import router as regulator_router


logging.basicConfig(
    level=logging.INFO if settings.NODE_ENV == "development" else logging.WARNING,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("bootstrap")


@asynccontextmanager
async def lifespan(_: FastAPI):
    logger.info("API listening on http://localhost:%s/api", settings.PORT)
    logger.info("Swagger UI:    http://localhost:%s/docs", settings.PORT)
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="GlimmoraLife API",
        description="Backend for the GlimmoraLife insurance workflow platform.",
        version="0.1.0",
        docs_url="/docs",
        openapi_url="/openapi.json",
        swagger_ui_parameters={"persistAuthorization": True},
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Request-Id", "Idempotency-Key"],
    )

    install_exception_handlers(app)

    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    # Mirror NestJS's `app.setGlobalPrefix('api')`. Every router lives under /api.
    routers = [
        health_router,
        auth_router,
        applications_router,
        agent_router,
        ops_router,
        medical_router,
        underwriter_router,
        manager_router,
        admin_router,
        plans_router,
        ai_router,
        claims_router,
        regulator_router,
    ]
    for r in routers:
        app.include_router(r, prefix="/api")

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=settings.NODE_ENV == "development")
