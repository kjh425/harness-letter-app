from datetime import UTC, datetime

from fastapi import Depends, FastAPI, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.letters import to_detail, to_list_item
from app.models import Letter, User
from app.schemas import (
    LetterCreateRequest,
    LetterDetail,
    LetterListItem,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.security import create_access_token, decode_access_token, hash_password, verify_password

app = FastAPI(title="Time Letter API")


@app.on_event("startup")
def create_tables() -> None:
    Base.metadata.create_all(bind=engine)


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing token")
    user_id = decode_access_token(authorization.removeprefix("Bearer ").strip())
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    return user


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/auth/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> User:
    existing = db.scalar(
        select(User).where((User.username == payload.username) | (User.email == payload.email))
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="User already exists")

    user = User(
        username=payload.username,
        password_hash=hash_password(payload.password),
        name=payload.name,
        phone=payload.phone,
        email=str(payload.email),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    user = db.scalar(select(User).where(User.username == payload.username))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return TokenResponse(access_token=create_access_token(user.id))


@app.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@app.post("/letters", response_model=LetterDetail, status_code=status.HTTP_201_CREATED)
def create_letter(
    payload: LetterCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LetterDetail:
    unlock_at = payload.unlock_at
    if unlock_at.tzinfo is None:
        unlock_at = unlock_at.replace(tzinfo=UTC)
    if unlock_at <= datetime.now(UTC):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="unlock_at must be future")

    letter = Letter(
        owner_id=current_user.id,
        title=payload.title,
        body=payload.body,
        unlock_at=unlock_at,
    )
    db.add(letter)
    db.commit()
    db.refresh(letter)
    return to_detail(letter)


@app.get("/letters", response_model=list[LetterListItem])
def list_letters(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LetterListItem]:
    letters = db.scalars(
        select(Letter).where(Letter.owner_id == current_user.id).order_by(Letter.unlock_at)
    ).all()
    return [to_list_item(letter) for letter in letters]


@app.get("/letters/{letter_id}", response_model=LetterDetail)
def get_letter(
    letter_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LetterDetail:
    letter = db.get(Letter, letter_id)
    if not letter or letter.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Letter not found")
    return to_detail(letter)

