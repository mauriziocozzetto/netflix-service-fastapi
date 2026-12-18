from collections.abc import Generator
from sqlalchemy import event
from sqlmodel import Session, SQLModel, create_engine

from app.config import DATABASE_URL

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)


@event.listens_for(engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def init_db(target_engine=engine) -> None:
    """Crea le tabelle SQLite mancanti senza alterare i dati esistenti."""
    SQLModel.metadata.create_all(target_engine)


def get_session() -> Generator[Session, None, None]:
    """Dependency FastAPI che fornisce una sessione SQLModel per richiesta."""
    with Session(engine) as session:
        yield session
