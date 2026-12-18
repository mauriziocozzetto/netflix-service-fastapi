from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import AUTO_SEED, FRONTEND_ORIGINS, FRONTEND_ORIGIN_REGEX
from app.database import init_db
from app.routers import auth, catalog, my_list, progress
from app.schemas import HealthOut
from app.seed import seed_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    if AUTO_SEED:
        seed_if_empty()
    yield


app = FastAPI(
    title="NEXTFLIX API",
    version="1.0.0",
    description=(
        "Backend FastAPI + SQLModel per NEXTFLIX: catalogo film e serie TV, "
        "episodi reali su SQLite, lista personale, avanzamento visione e autenticazione "
        "ibrida (cookie HttpOnly + JWT Bearer) pronta per Render + Cloudflare Pages."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_origin_regex=FRONTEND_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api", response_model=HealthOut, tags=["Sistema"])
@app.get("/api/health", response_model=HealthOut, tags=["Sistema"])
def health_check() -> HealthOut:
    return HealthOut(status="ok", message="NEXTFLIX API running")


app.include_router(auth.router)
app.include_router(catalog.router)
app.include_router(my_list.router)
app.include_router(progress.router)
