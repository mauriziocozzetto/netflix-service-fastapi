import time
import uuid
from typing import Optional

from sqlalchemy import Boolean, Column, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlmodel import Field, Relationship, SQLModel


def now_ms() -> int:
    return int(time.time() * 1000)


def new_id() -> str:
    return uuid.uuid4().hex


class User(SQLModel, table=True):
    __tablename__ = "User"

    id: str = Field(
        default_factory=new_id,
        sa_column=Column("id", String, primary_key=True),
    )
    name: str = Field(sa_column=Column("name", String, nullable=False))
    email: str = Field(sa_column=Column("email", String, nullable=False, unique=True))
    password_hash: str = Field(sa_column=Column("passwordHash", String, nullable=False))
    created_at: int = Field(
        default_factory=now_ms,
        sa_column=Column("createdAt", Integer, nullable=False),
    )


class Title(SQLModel, table=True):
    __tablename__ = "Title"

    id: str = Field(
        default_factory=new_id,
        sa_column=Column("id", String, primary_key=True),
    )
    slug: str = Field(sa_column=Column("slug", String, nullable=False, unique=True))
    name: str = Field(sa_column=Column("name", String, nullable=False))
    description: str = Field(sa_column=Column("description", String, nullable=False))
    year: int = Field(sa_column=Column("year", Integer, nullable=False))
    age_rating: str = Field(sa_column=Column("ageRating", String, nullable=False))
    duration: str = Field(sa_column=Column("duration", String, nullable=False))
    type: str = Field(sa_column=Column("type", String, nullable=False))
    genres: str = Field(sa_column=Column("genres", String, nullable=False))
    match: int = Field(default=90, sa_column=Column("match", Integer, nullable=False, default=90))
    image: str = Field(sa_column=Column("image", String, nullable=False))
    featured: bool = Field(
        default=False,
        sa_column=Column("featured", Boolean, nullable=False, default=False),
    )
    top10_rank: Optional[int] = Field(
        default=None,
        sa_column=Column("top10Rank", Integer, nullable=True),
    )
    is_new: bool = Field(
        default=False,
        sa_column=Column("isNew", Boolean, nullable=False, default=False),
    )
    cast: str = Field(sa_column=Column("cast", String, nullable=False))
    creator: str = Field(sa_column=Column("creator", String, nullable=False))
    created_at: int = Field(
        default_factory=now_ms,
        sa_column=Column("createdAt", Integer, nullable=False),
    )

    episodes: list["Episode"] = Relationship(back_populates="title")


class Episode(SQLModel, table=True):
    __tablename__ = "Episode"
    __table_args__ = (
        UniqueConstraint("titleId", "season", "number", name="Episode_titleId_season_number_key"),
        Index("Episode_titleId_season_idx", "titleId", "season"),
    )

    id: str = Field(
        default_factory=new_id,
        sa_column=Column("id", String, primary_key=True),
    )
    title_id: str = Field(
        sa_column=Column("titleId", String, ForeignKey("Title.id", ondelete="CASCADE"), nullable=False)
    )
    season: int = Field(default=1, sa_column=Column("season", Integer, nullable=False, default=1))
    number: int = Field(sa_column=Column("number", Integer, nullable=False))
    name: str = Field(sa_column=Column("name", String, nullable=False))
    duration: str = Field(sa_column=Column("duration", String, nullable=False))
    description: str = Field(sa_column=Column("description", String, nullable=False))
    created_at: int = Field(
        default_factory=now_ms,
        sa_column=Column("createdAt", Integer, nullable=False),
    )

    title: Optional[Title] = Relationship(back_populates="episodes")


class MyListItem(SQLModel, table=True):
    __tablename__ = "MyListItem"
    __table_args__ = (
        UniqueConstraint("userId", "titleId", name="MyListItem_userId_titleId_key"),
    )

    id: str = Field(
        default_factory=new_id,
        sa_column=Column("id", String, primary_key=True),
    )
    user_id: str = Field(
        sa_column=Column("userId", String, ForeignKey("User.id", ondelete="CASCADE"), nullable=False)
    )
    title_id: str = Field(
        sa_column=Column("titleId", String, ForeignKey("Title.id", ondelete="CASCADE"), nullable=False)
    )
    created_at: int = Field(
        default_factory=now_ms,
        sa_column=Column("createdAt", Integer, nullable=False),
    )


class WatchProgress(SQLModel, table=True):
    __tablename__ = "WatchProgress"
    __table_args__ = (
        UniqueConstraint("userId", "titleId", name="WatchProgress_userId_titleId_key"),
    )

    id: str = Field(
        default_factory=new_id,
        sa_column=Column("id", String, primary_key=True),
    )
    user_id: str = Field(
        sa_column=Column("userId", String, ForeignKey("User.id", ondelete="CASCADE"), nullable=False)
    )
    title_id: str = Field(
        sa_column=Column("titleId", String, ForeignKey("Title.id", ondelete="CASCADE"), nullable=False)
    )
    progress: int = Field(default=0, sa_column=Column("progress", Integer, nullable=False, default=0))
    updated_at: int = Field(
        default_factory=now_ms,
        sa_column=Column("updatedAt", Integer, nullable=False),
    )
