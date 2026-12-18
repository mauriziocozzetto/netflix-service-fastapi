from pathlib import Path
import os
from typing import Literal, cast

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _resolve_database_url(raw_url: str) -> str:
    """Risolve percorsi SQLite relativi rispetto a backend/ e crea la cartella genitore se necessario."""
    if raw_url.startswith("sqlite:///./"):
        rel = raw_url[len("sqlite:///./"):]
        db_path = (BASE_DIR / rel).resolve()
        db_path.parent.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{db_path}"

    if raw_url.startswith("sqlite:////"):
        abs_path = Path(raw_url[len("sqlite:///"):])
        abs_path.parent.mkdir(parents=True, exist_ok=True)

    return raw_url


def _parse_samesite(raw: str) -> Literal["lax", "strict", "none"]:
    val = raw.strip().lower()
    if val in ("lax", "strict", "none"):
        return cast(Literal["lax", "strict", "none"], val)
    return "lax"


DATABASE_URL: str = _resolve_database_url(os.getenv("DATABASE_URL", "sqlite:///./netflix.db"))
JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-secret-change-in-production")
JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_DAYS: int = int(os.getenv("JWT_EXPIRE_DAYS", "30"))
COOKIE_NAME: str = os.getenv("COOKIE_NAME", "nextflix_session")
COOKIE_SECURE: bool = os.getenv("COOKIE_SECURE", "false").lower() == "true"
COOKIE_SAMESITE: Literal["lax", "strict", "none"] = _parse_samesite(
    os.getenv("COOKIE_SAMESITE", "lax")
)
FRONTEND_ORIGINS: list[str] = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
FRONTEND_ORIGIN_REGEX: str = os.getenv("FRONTEND_ORIGIN_REGEX", "").strip()
AUTO_SEED: bool = os.getenv("AUTO_SEED", "true").lower() == "true"
