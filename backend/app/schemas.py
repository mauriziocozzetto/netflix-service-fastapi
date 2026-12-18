from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models import Episode, Title


class EpisodeOut(BaseModel):
    id: str
    season: int
    number: int
    name: str
    duration: str
    description: str


class TitleOut(BaseModel):
    id: str
    slug: str
    name: str
    description: str
    year: int
    ageRating: str
    duration: str
    type: Literal["movie", "series"]
    genres: str
    match: int
    image: str
    featured: bool
    top10Rank: Optional[int] = None
    progress: Optional[int] = None
    isNew: bool
    cast: str
    creator: str


class TitleDetailOut(TitleOut):
    episodes: list[EpisodeOut]
    related: list[TitleOut]


class RowsPayloadOut(BaseModel):
    featured: Optional[TitleOut] = None
    continueWatching: list[TitleOut]
    top10: list[TitleOut]
    trending: list[TitleOut]
    series: list[TitleOut]
    movies: list[TitleOut]
    newReleases: list[TitleOut]
    becauseYouWatched: list[TitleOut]


def _validate_name(v: str) -> str:
    cleaned = v.strip()
    if len(cleaned) < 2:
        raise ValueError("Il nome deve avere almeno 2 caratteri")
    if len(cleaned) > 40:
        raise ValueError("Il nome può avere al massimo 40 caratteri")
    return cleaned


def _clean_email(v: object, max_length: Optional[int] = None) -> object:
    if isinstance(v, str):
        trimmed = v.strip().lower()
        if max_length is not None and len(trimmed) > max_length:
            raise ValueError(f"L'email può avere al massimo {max_length} caratteri")
        return trimmed
    return v


class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        return _validate_name(v)

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, v: object) -> object:
        return _clean_email(v, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, v: object) -> object:
        return _clean_email(v)


class UpdateProfileRequest(BaseModel):
    name: str
    email: EmailStr
    currentPassword: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        return _validate_name(v)

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, v: object) -> object:
        return _clean_email(v, max_length=100)


class ChangePasswordRequest(BaseModel):
    currentPassword: str = Field(min_length=1)
    newPassword: str = Field(min_length=8, max_length=72)


class ChangePasswordOut(BaseModel):
    ok: Literal[True] = True
    accessToken: str


class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1)


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    createdAt: Optional[int] = None


class AuthUserOut(UserOut):
    accessToken: str


class SessionOut(BaseModel):
    authenticated: bool
    user: Optional[UserOut] = None


class MyListAddRequest(BaseModel):
    titleId: str = Field(min_length=1)


class ProgressRequest(BaseModel):
    titleId: str = Field(min_length=1)
    progress: int = Field(ge=0, le=100)


class OkOut(BaseModel):
    ok: Literal[True] = True


class HealthOut(BaseModel):
    status: str
    message: str


def title_to_out(title: Title, progress: Optional[int] = None) -> TitleOut:
    return TitleOut(
        id=title.id,
        slug=title.slug,
        name=title.name,
        description=title.description,
        year=title.year,
        ageRating=title.age_rating,
        duration=title.duration,
        type="series" if title.type == "series" else "movie",
        genres=title.genres,
        match=title.match,
        image=title.image,
        featured=bool(title.featured),
        top10Rank=title.top10_rank,
        progress=progress,
        isNew=bool(title.is_new),
        cast=title.cast,
        creator=title.creator,
    )


def episode_to_out(ep: Episode) -> EpisodeOut:
    return EpisodeOut(
        id=ep.id,
        season=ep.season,
        number=ep.number,
        name=ep.name,
        duration=ep.duration,
        description=ep.description,
    )
