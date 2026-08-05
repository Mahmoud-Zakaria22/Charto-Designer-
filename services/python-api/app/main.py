from fastapi import FastAPI

from app.api.routes.datasets import router as datasets_router
from app.api.routes.exports import router as exports_router
from app.api.routes.governance import router as governance_router
from app.api.routes.health import router as health_router
from app.api.routes.insights import router as insights_router
from app.api.routes.recommendations import router as recommendations_router
from app.api.routes.templates import router as templates_router
from app.api.routes.uploads import router as uploads_router
from app.api.routes.workspace_state import router as workspace_state_router
from app.core.config import get_settings
from app.core.security import SecurityMiddleware

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    docs_url="/docs" if settings.app_env != "production" else None,
    redoc_url=None,
)
app.add_middleware(
    SecurityMiddleware,
    rate_limit=settings.api_rate_limit_per_minute,
    rate_window_seconds=60,
)
app.include_router(health_router)
app.include_router(uploads_router)
app.include_router(datasets_router)
app.include_router(recommendations_router)
app.include_router(templates_router)
app.include_router(exports_router)
app.include_router(insights_router)
app.include_router(workspace_state_router)
app.include_router(governance_router)
