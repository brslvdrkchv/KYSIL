from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Integer,
    String,
    Text,
    create_engine,
    text,
)
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings


def _normalize_db_url(raw_url: str) -> str:
    url = raw_url.strip()
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


engine = create_engine(_normalize_db_url(settings.database_url), pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


class Base(DeclarativeBase):
    pass


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(128), unique=True, index=True, nullable=True)
    password_hash = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    telegram_id = Column(String(64), unique=True, index=True, nullable=True)
    telegram_username = Column(String(128), nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=True)
    full_name = Column(String(255), nullable=False)
    role = Column(String(32), default="student", nullable=False)  # student | elder | curator | admin
    department_code = Column(String(128), nullable=True)
    union_code = Column(String(128), nullable=True)
    faculty_course = Column(String(255), nullable=True)
    orcid = Column(String(128), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class DepartmentToken(Base):
    __tablename__ = "department_tokens"

    id = Column(Integer, primary_key=True)
    token_code = Column(String(64), unique=True, index=True, nullable=False)
    department_code = Column(String(128), nullable=False)
    is_used = Column(Boolean, default=False, nullable=False)
    used_by_user_id = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True)
    kind = Column(String(32), nullable=False)  # circle | active
    target_id = Column(String(128), nullable=False)
    target_name = Column(String(255), nullable=False)
    recipient_name = Column(String(255), nullable=True)
    student_name = Column(String(255), nullable=False)
    course_faculty = Column(String(255), nullable=False)
    telegram = Column(String(128), nullable=False)
    email = Column(String(255), nullable=True)
    motivation = Column(Text, nullable=True)
    status = Column(String(32), default="new", nullable=False)  # new | approved | rejected
    created_at = Column(DateTime(timezone=True), default=utcnow)


class MonthlyReport(Base):
    __tablename__ = "monthly_reports"

    id = Column(Integer, primary_key=True)
    report_month = Column(String(7), index=True, nullable=False)  # YYYY-MM
    union_name = Column(String(128), nullable=False)
    department_name = Column(String(255), nullable=False)
    meeting_date_location = Column(String(255), nullable=False)
    topic = Column(String(255), nullable=False)
    speakers_and_attendance = Column(Text, nullable=False)
    social_link = Column(String(512), nullable=True)
    submitted_by = Column(String(255), nullable=True)
    status = Column(String(32), default="green", nullable=False)  # green | yellow | red
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Certificate(Base):
    __tablename__ = "certificates"

    id = Column(Integer, primary_key=True)
    cert_code = Column(String(64), unique=True, index=True, nullable=False)
    holder_name = Column(String(255), nullable=False)
    event_or_status = Column(String(255), nullable=False)
    credits_hours = Column(String(64), nullable=True)
    template_key = Column(String(64), default="standard", nullable=False)
    bg_asset_id = Column(Integer, nullable=True)
    file_url = Column(String(512), nullable=True)
    issued_at = Column(DateTime(timezone=True), default=utcnow)


class StoredFile(Base):
    __tablename__ = "stored_files"

    id = Column(Integer, primary_key=True)
    category = Column(String(64), nullable=False)
    original_filename = Column(String(255), nullable=False)
    object_key = Column(String(512), unique=True, nullable=False)
    public_url = Column(String(512), nullable=False)
    content_type = Column(String(128), nullable=True)
    size_bytes = Column(Integer, default=0)
    uploaded_by = Column(String(128), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class DirectoryOfficial(Base):
    __tablename__ = "directory_officials"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(32), index=True, nullable=False)  # leadership | department | curator | other
    ref_key = Column(String(128), index=True, nullable=True)
    position_title = Column(String(255), nullable=False)
    union_name = Column(String(128), nullable=True)
    full_name = Column(String(255), nullable=False)
    course_faculty = Column(String(255), nullable=True)
    telegram_handle = Column(String(128), nullable=True)
    phone = Column(String(64), nullable=True)
    email = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class CircleDirectory(Base):
    __tablename__ = "circle_directory"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(128), unique=True, index=True, nullable=False)
    union_key = Column(String(64), index=True, nullable=False)
    union_name = Column(String(128), nullable=False)
    name = Column(String(255), nullable=False)
    circle_type = Column(String(32), default="СНГ", nullable=False)
    level = Column(String(128), default="Клінічна практика (4–6 курси)", nullable=False)
    head_of_dept = Column(String(255), nullable=True)
    supervisor = Column(String(255), nullable=True)
    elder_name = Column(String(255), nullable=False)
    elder_course = Column(String(128), nullable=True)
    elder_telegram = Column(String(128), nullable=True)
    elder_phone = Column(String(64), nullable=True)
    elder_email = Column(String(255), nullable=True)
    clinical_base = Column(String(255), nullable=True)
    schedule = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class NewsArticle(Base):
    __tablename__ = "news_articles"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(140), unique=True, index=True, nullable=False)
    title = Column(String(320), nullable=False)
    category = Column(String(64), default="conferences", index=True, nullable=False)
    category_label = Column(String(96), default="НОВИНИ СНТ", nullable=False)
    date_label = Column(String(64), nullable=False)
    image_url = Column(String(512), default="assets/images/snt-hero.jpg", nullable=False)
    lead = Column(Text, nullable=False)
    content_html = Column(Text, nullable=False)
    cta_text = Column(String(160), default="Детальніше про СНТ", nullable=True)
    cta_url = Column(String(255), default="events.html", nullable=True)
    is_published = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    # Safe idempotent column migrations for already-created Neon tables
    migrations = [
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(128)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS faculty_course VARCHAR(255)",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS notes TEXT",
        "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_username ON users (username)",
        "ALTER TABLE stored_files ADD COLUMN IF NOT EXISTS uploaded_by VARCHAR(128)",
        "ALTER TABLE certificates ADD COLUMN IF NOT EXISTS template_key VARCHAR(64) NOT NULL DEFAULT 'standard'",
        "ALTER TABLE certificates ADD COLUMN IF NOT EXISTS bg_asset_id INTEGER",
    ]
    with engine.begin() as conn:
        for sql in migrations:
            try:
                conn.execute(text(sql))
            except Exception:
                pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
