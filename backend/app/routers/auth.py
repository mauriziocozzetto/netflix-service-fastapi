from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlmodel import Session, select

from app.auth import (
    clear_session_cookie,
    create_access_token,
    get_current_user,
    get_optional_user,
    hash_password,
    set_session_cookie,
    verify_password,
)
from app.database import get_session
from app.models import User
from app.schemas import (
    AuthUserOut,
    ChangePasswordOut,
    ChangePasswordRequest,
    DeleteAccountRequest,
    LoginRequest,
    OkOut,
    RegisterRequest,
    SessionOut,
    UpdateProfileRequest,
    UserOut,
)

router = APIRouter(prefix="/api/auth", tags=["Autenticazione"])


def _user_to_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        createdAt=user.created_at,
    )


def _auth_user_to_out(user: User, token: str) -> AuthUserOut:
    return AuthUserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        createdAt=user.created_at,
        accessToken=token,
    )


@router.post("/register", response_model=AuthUserOut, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: Response,
    session: Session = Depends(get_session),
) -> AuthUserOut:
    existing = session.exec(select(User).where(User.email == payload.email)).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Esiste già un account con questa email",
        )

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    session.add(user)
    session.commit()
    session.refresh(user)

    token = create_access_token(user.id)
    set_session_cookie(response, token)
    return _auth_user_to_out(user, token)


@router.post("/login", response_model=AuthUserOut)
def login(
    payload: LoginRequest,
    response: Response,
    session: Session = Depends(get_session),
) -> AuthUserOut:
    user = session.exec(select(User).where(User.email == payload.email)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenziali non valide. Controlla email e password.",
        )

    token = create_access_token(user.id)
    set_session_cookie(response, token)
    return _auth_user_to_out(user, token)


@router.post("/logout", response_model=OkOut)
def logout(response: Response) -> OkOut:
    clear_session_cookie(response)
    return OkOut()


@router.get("/me", response_model=SessionOut)
def me(user: Optional[User] = Depends(get_optional_user)) -> SessionOut:
    if user is None:
        return SessionOut(authenticated=False, user=None)
    return SessionOut(
        authenticated=True,
        user=_user_to_out(user),
    )


@router.patch("/me", response_model=UserOut)
def update_profile(
    payload: UpdateProfileRequest,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> UserOut:
    if payload.email != user.email:
        if not payload.currentPassword:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Inserisci la password attuale per modificare l'email.",
            )
        if not verify_password(payload.currentPassword, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La password attuale non è corretta.",
            )
        existing = session.exec(
            select(User).where(User.email == payload.email, User.id != user.id)
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Esiste già un account con questa email",
            )

    user.name = payload.name
    user.email = payload.email
    session.add(user)
    session.commit()
    session.refresh(user)
    return _user_to_out(user)


@router.post("/change-password", response_model=ChangePasswordOut)
def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> ChangePasswordOut:
    if not verify_password(payload.currentPassword, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La password attuale non è corretta.",
        )
    if payload.newPassword == payload.currentPassword:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La nuova password deve essere diversa da quella attuale.",
        )

    user.password_hash = hash_password(payload.newPassword)
    session.add(user)
    session.commit()

    token = create_access_token(user.id)
    set_session_cookie(response, token)
    return ChangePasswordOut(ok=True, accessToken=token)


@router.delete("/me", response_model=OkOut)
def delete_account(
    payload: DeleteAccountRequest,
    response: Response,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> OkOut:
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password non corretta. Impossibile eliminare l'account.",
        )

    session.delete(user)
    session.commit()
    clear_session_cookie(response)
    return OkOut()
