import json
from pathlib import Path

from sqlalchemy import func
from sqlmodel import Session, select

from app.auth import hash_password
from app.database import engine, init_db
from app.models import Episode, MyListItem, Title, User, WatchProgress, now_ms

SEED_FILE = Path(__file__).resolve().parent / "seed_data.json"
DEMO_EMAIL = "demo@nextflix.it"
DEMO_PASSWORD = "demo1234"
DEMO_MY_LIST_SLUGS = ["red-diamonds", "regno-di-ghiaccio", "il-maestro-di-scacchi"]
DEMO_WATCH_PROGRESS = [
    ("stelle-di-velluto", 68),
    ("il-codice-templare", 45),
    ("notte-bruta", 22),
    ("sotto-il-vesuvio", 12),
]


def seed_if_empty(target_engine=engine) -> bool:
    """Popola il database SQLite se vuoto (utile su deploy Render o nuovi cloni)."""
    init_db(target_engine)

    with Session(target_engine) as session:
        existing_count = session.exec(select(func.count()).select_from(Title)).one()
        if existing_count > 0:
            return False

        raw = json.loads(SEED_FILE.read_text(encoding="utf-8"))
        title_by_slug: dict[str, Title] = {}

        for item in raw.get("titles", []):
            title = Title(
                slug=item["slug"],
                name=item["name"],
                description=item["description"],
                year=item["year"],
                age_rating=item["ageRating"],
                duration=item["duration"],
                type=item["type"],
                genres=item["genres"],
                match=item["match"],
                image=item["image"],
                featured=bool(item["featured"]),
                top10_rank=item.get("top10Rank"),
                is_new=bool(item["isNew"]),
                cast=item["cast"],
                creator=item["creator"],
            )
            session.add(title)
            session.flush()
            title_by_slug[title.slug] = title

        for ep in raw.get("episodes", []):
            parent = title_by_slug.get(ep["titleSlug"])
            if not parent:
                continue
            session.add(
                Episode(
                    title_id=parent.id,
                    season=ep["season"],
                    number=ep["number"],
                    name=ep["name"],
                    duration=ep["duration"],
                    description=ep["description"],
                )
            )

        demo_user = session.exec(select(User).where(User.email == DEMO_EMAIL)).first()
        if not demo_user:
            demo_user = User(
                name="Demo",
                email=DEMO_EMAIL,
                password_hash=hash_password(DEMO_PASSWORD),
            )
            session.add(demo_user)
            session.flush()

        for slug in DEMO_MY_LIST_SLUGS:
            title = title_by_slug.get(slug)
            if title:
                session.add(MyListItem(user_id=demo_user.id, title_id=title.id))

        for slug, progress in DEMO_WATCH_PROGRESS:
            title = title_by_slug.get(slug)
            if title:
                session.add(
                    WatchProgress(
                        user_id=demo_user.id,
                        title_id=title.id,
                        progress=progress,
                        updated_at=now_ms(),
                    )
                )

        session.commit()
        return True


if __name__ == "__main__":
    seeded = seed_if_empty()
    print("Database popolato con successo." if seeded else "Database già popolato.")
