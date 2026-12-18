from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select

from app.auth import get_current_user
from app.database import get_session
from app.models import MyListItem, Title, User
from app.schemas import MyListAddRequest, OkOut, TitleOut, title_to_out

router = APIRouter(prefix="/api/my-list", tags=["La mia lista"])


@router.get("", response_model=list[TitleOut])
def get_my_list(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> list[TitleOut]:
    rows = session.exec(
        select(MyListItem, Title)
        .join(Title, MyListItem.title_id == Title.id)
        .where(MyListItem.user_id == user.id)
        .order_by(MyListItem.created_at.desc())  # type: ignore[attr-defined]
    ).all()
    return [title_to_out(title, None) for _, title in rows]


@router.post("", response_model=OkOut)
def add_to_my_list(
    payload: MyListAddRequest,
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
        select(MyListItem).where(
            MyListItem.user_id == user.id,
            MyListItem.title_id == payload.titleId,
        )
    ).first()

    if not existing:
        session.add(MyListItem(user_id=user.id, title_id=payload.titleId))
        session.commit()

    return OkOut()


@router.delete("", response_model=OkOut)
def remove_from_my_list(
    titleId: str = Query(min_length=1),
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> OkOut:
    items = session.exec(
        select(MyListItem).where(
            MyListItem.user_id == user.id,
            MyListItem.title_id == titleId,
        )
    ).all()
    for item in items:
        session.delete(item)
    session.commit()
    return OkOut()
