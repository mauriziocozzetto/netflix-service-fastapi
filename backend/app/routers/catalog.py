import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select

from app.auth import get_optional_user
from app.database import get_session
from app.models import Episode, Title, User, WatchProgress
from app.schemas import RowsPayloadOut, TitleDetailOut, TitleOut, episode_to_out, title_to_out

router = APIRouter(prefix="/api", tags=["Catalogo"])

BECAUSE_RE = re.compile(r"Thriller|Crime|Giallo|Mistero|Noir")


def _progress_map_for_user(
    session: Session,
    user: Optional[User],
) -> dict[str, tuple[int, int]]:
    if not user:
        return {}
    rows = session.exec(
        select(WatchProgress).where(WatchProgress.user_id == user.id)
    ).all()
    return {row.title_id: (row.progress, row.updated_at) for row in rows}


@router.get("/rows", response_model=RowsPayloadOut)
def get_rows(
    session: Session = Depends(get_session),
    user: Optional[User] = Depends(get_optional_user),
) -> RowsPayloadOut:
    rows = session.exec(select(Title)).all()
    progress_map = _progress_map_for_user(session, user)

    all_titles = [
        title_to_out(t, progress_map[t.id][0] if t.id in progress_map else None)
        for t in rows
    ]

    featured = next((t for t in all_titles if t.featured), None)

    continue_watching: list[TitleOut] = []
    if user:
        continue_watching = sorted(
            [t for t in all_titles if t.progress is not None and 0 < t.progress < 95],
            key=lambda t: progress_map.get(t.id, (0, 0))[1],
            reverse=True,
        )

    top10 = sorted(
        [t for t in all_titles if t.top10Rank is not None],
        key=lambda t: t.top10Rank if t.top10Rank is not None else 99,
    )

    trending = sorted(all_titles, key=lambda t: t.match, reverse=True)[:10]

    newest_key = lambda t: (-t.year, t.name)
    series = sorted([t for t in all_titles if t.type == "series"], key=newest_key)
    movies = sorted([t for t in all_titles if t.type == "movie"], key=newest_key)
    new_releases = sorted([t for t in all_titles if t.isNew], key=newest_key)

    watched_ids = {t.id for t in continue_watching}
    because_you_watched = sorted(
        [
            t
            for t in all_titles
            if BECAUSE_RE.search(t.genres) and t.id not in watched_ids
        ],
        key=lambda t: t.match,
        reverse=True,
    )[:10]

    return RowsPayloadOut(
        featured=featured,
        continueWatching=continue_watching,
        top10=top10,
        trending=trending,
        series=series,
        movies=movies,
        newReleases=new_releases,
        becauseYouWatched=because_you_watched,
    )


@router.get("/titles", response_model=list[TitleOut])
def list_titles(
    q: str = Query(default=""),
    type: str = Query(default=""),
    genre: str = Query(default=""),
    session: Session = Depends(get_session),
    user: Optional[User] = Depends(get_optional_user),
) -> list[TitleOut]:
    progress_map = _progress_map_for_user(session, user)
    titles = [
        title_to_out(t, progress_map[t.id][0] if t.id in progress_map else None)
        for t in session.exec(select(Title)).all()
    ]

    q_norm = q.strip().lower()
    if q_norm:
        titles = [
            t
            for t in titles
            if any(
                q_norm in field.lower()
                for field in (t.name, t.description, t.genres, t.cast, t.creator)
            )
        ]
        titles.sort(
            key=lambda t: (
                not t.name.lower().startswith(q_norm),
                -t.match,
            )
        )

    if type in ("movie", "series"):
        titles = [t for t in titles if t.type == type]

    genre_norm = genre.strip().lower()
    if genre_norm:
        titles = [t for t in titles if genre_norm in t.genres.lower()]

    if not q_norm:
        titles.sort(key=lambda t: (-t.year, t.name))

    return titles


@router.get("/titles/{title_id}", response_model=TitleDetailOut)
def get_title_detail(
    title_id: str,
    session: Session = Depends(get_session),
    user: Optional[User] = Depends(get_optional_user),
) -> TitleDetailOut:
    title = session.get(Title, title_id)
    if not title:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Titolo non trovato",
        )

    db_episodes = session.exec(
        select(Episode)
        .where(Episode.title_id == title_id)
        .order_by(Episode.season, Episode.number)
    ).all()

    progress_map = _progress_map_for_user(session, user)
    current = title_to_out(
        title,
        progress_map[title.id][0] if title.id in progress_map else None,
    )

    all_titles = [
        title_to_out(t, progress_map[t.id][0] if t.id in progress_map else None)
        for t in session.exec(select(Title)).all()
    ]

    title_genres = title.genres.split(",")
    primary_genre = title_genres[0] if title_genres else ""

    related_pool = sorted(
        [
            t
            for t in all_titles
            if t.id != title.id and primary_genre in t.genres.split(",")
        ],
        key=lambda t: t.match,
        reverse=True,
    )

    if len(related_pool) < 6:
        seen_ids = {r.id for r in related_pool}
        fallback = sorted(
            [
                t
                for t in all_titles
                if t.id != title.id
                and t.id not in seen_ids
                and any(g in title_genres for g in t.genres.split(","))
            ],
            key=lambda t: t.match,
            reverse=True,
        )
        related_pool.extend(fallback)

    return TitleDetailOut(
        **current.model_dump(),
        episodes=[episode_to_out(ep) for ep in db_episodes],
        related=related_pool[:6],
    )
