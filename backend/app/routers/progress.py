from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.auth import get_current_user
from app.database import get_session
from app.models import Title, User, WatchProgress, now_ms
from app.schemas import OkOut, ProgressRequest

router = APIRouter(prefix="/api/progress", tags=["Avanzamento"])


@router.post("", response_model=OkOut)
def save_progress(
    payload: ProgressRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> OkOut:
    title = session.get(Title, payload.titleId)
    if not title:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Titolo non trovato",
        )

    existing = session.exec(
        select(WatchProgress).where(
            WatchProgress.user_id == user.id,
            WatchProgress.title_id == payload.titleId,
        )
    ).first()

    if existing:
        existing.progress = payload.progress
        existing.updated_at = now_ms()
        session.add(existing)
    else:
        session.add(
            WatchProgress(
                user_id=user.id,
                title_id=payload.titleId,
                progress=payload.progress,
                updated_at=now_ms(),
            )
        )

    session.commit()
    return OkOut()
