from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import html as html_lib
import io
import json
import os
from pathlib import Path
import secrets
from typing import Optional
from urllib.parse import quote

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, RedirectResponse, StreamingResponse
import httpx
import jwt
from openpyxl import Workbook
from pydantic import BaseModel
import qrcode
from sqlalchemy.orm import Session

from .config import settings
from .database import (
    Application,
    Certificate,
    CircleDirectory,
    DepartmentToken,
    DirectoryOfficial,
    MonthlyReport,
    SessionLocal,
    StoredFile,
    User,
    get_db,
    init_db,
)
from .storage import generate_download_url, is_storage_configured, upload_bytes_to_cloud

PORTAL_PUBLIC_URL = os.getenv("PORTAL_PUBLIC_URL", "https://brslvdrkchv.github.io/KYSIL")

ROLE_TITLES_UK = {
    "student": "Дійсний член СНТ",
    "elder": "Староста гуртка (СНГ)",
    "curator": "Куратор Спілки",
    "admin": "Рада СНТ (Адміністратор)",
}

app = FastAPI(title=settings.app_name, version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================================================================
# PASSWORD HASHING (PBKDF2-HMAC-SHA256) & JWT RBAC AUTH
# ==============================================================================
def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"pbkdf2_sha256${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: Optional[str]) -> bool:
    if not stored_hash or not stored_hash.startswith("pbkdf2_sha256$"):
        return False
    try:
        _, salt, expected_hex = stored_hash.split("$", 2)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def issue_jwt(user: User) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=settings.jwt_ttl_hours)
    return jwt.encode(
        {
            "sub": str(user.id),
            "username": user.username,
            "role": user.role,
            "name": user.full_name,
            "purpose": "session",
            "exp": exp,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )


def issue_qr_login_bundle(user: User) -> dict:
    """Generates a 7-day signed QR login link & PNG QR image URL (never exposes raw password)."""
    exp = datetime.now(timezone.utc) + timedelta(days=7)
    qr_tok = jwt.encode(
        {
            "sub": str(user.id),
            "username": user.username,
            "purpose": "qr_login",
            "exp": exp,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )
    login_url = f"{PORTAL_PUBLIC_URL.rstrip('/')}/cabinet.html?qr_login={quote(qr_tok, safe='')}"
    qr_png_url = f"{settings.public_base_url.rstrip('/')}/api/qr/login-image?token={quote(qr_tok, safe='')}"
    return {
        "qr_login_url": login_url,
        "qr_image_url": qr_png_url,
        "expires_days": 7,
    }


def issue_view_token(user: User, days: int = 7) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=days)
    return jwt.encode(
        {
            "sub": str(user.id),
            "role": user.role,
            "purpose": "db_view",
            "exp": exp,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )


def verify_view_token(token: str, db: Session, allowed_roles=("curator", "admin")) -> User:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        if payload.get("purpose") not in ("db_view", "session"):
            raise ValueError("wrong purpose")
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Посилання застаріло або недійсне. Відкрийте актуальне посилання з кабінету.")
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active or user.role not in allowed_roles:
        raise HTTPException(status_code=403, detail="Недостатньо прав для перегляду цієї бази даних.")
    return user


def serialize_user(u: User) -> dict:
    return {
        "id": u.id,
        "username": u.username,
        "full_name": u.full_name,
        "role": u.role,
        "is_active": u.is_active,
        "department_code": u.department_code,
        "union_code": u.union_code,
        "faculty_course": u.faculty_course,
        "orcid": u.orcid,
        "telegram_username": u.telegram_username,
        "notes": u.notes,
        "created_at": u.created_at.isoformat() if u.created_at else None,
    }


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Потрібна авторизація в особистому кабінеті")
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="Сесія недійсна або застаріла — увійдіть повторно")

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=403, detail="Акаунт деактивовано адміністратором СНТ")
    return user


def require_roles(*allowed_roles: str):
    def _checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail=f"Недостатньо повноважень (ваша роль: {user.role})",
            )
        return user

    return _checker


def seed_initial_accounts() -> None:
    """Creates starter role-based personal accounts if they don't exist yet.
    Admin can immediately change passwords, disable, or create new personal accounts via the Admin Cabinet.
    """
    db = SessionLocal()
    try:
        admin_pass = os.getenv("ADMIN_INITIAL_PASSWORD", "KysilAdmin2026!")
        starter_accounts = [
            {
                "username": "admin",
                "password": admin_pass,
                "full_name": "Голова / Рада СНТ ім. О.А. Киселя",
                "role": "admin",
                "union_code": "Усі 8 Спілок",
                "department_code": "Рада СНТ НМУ",
                "faculty_course": "Виконавчий орган СНТ",
                "notes": "Головний акаунт адміністратора (рекомендуємо змінити пароль після першого входу)",
            },
            {
                "username": "curator_surg",
                "password": os.getenv("CURATOR_DEMO_PASSWORD", "CuratorSurg2026!"),
                "full_name": "Куратор Хірургічної спілки",
                "role": "curator",
                "union_code": "Хірургічна спілка",
                "department_code": "13 кафедр хірургічного профілю",
                "faculty_course": "Галузевий куратор СНТ",
                "notes": "Персональний кабінет куратора Спілки",
            },
            {
                "username": "elder_surg",
                "password": os.getenv("ELDER_DEMO_PASSWORD", "ElderSurg2026!"),
                "full_name": "Староста СНГ хірургії",
                "role": "elder",
                "union_code": "Хірургічна спілка",
                "department_code": "Кафедра хірургії №1",
                "faculty_course": "Медичний ф-т №1, 5 курс",
                "notes": "Персональний кабінет старости гуртка",
            },
            {
                "username": "member_snt",
                "password": os.getenv("MEMBER_DEMO_PASSWORD", "MemberSnt2026!"),
                "full_name": "Дійсний член СНТ (Дослідник)",
                "role": "student",
                "union_code": "Хірургічна спілка",
                "department_code": "Кафедра хірургії №1",
                "faculty_course": "Медичний ф-т №1, 4 курс",
                "orcid": "https://orcid.org/0009-0004-1234-5678",
                "notes": "Персональний кабінет дійсного члена СНТ",
            },
        ]

        for acc in starter_accounts:
            exists = db.query(User).filter(User.username == acc["username"]).first()
            if not exists:
                db.add(
                    User(
                        username=acc["username"],
                        password_hash=hash_password(acc["password"]),
                        is_active=True,
                        full_name=acc["full_name"],
                        role=acc["role"],
                        union_code=acc["union_code"],
                        department_code=acc["department_code"],
                        faculty_course=acc["faculty_course"],
                        orcid=acc.get("orcid"),
                        notes=acc["notes"],
                    )
                )
        db.commit()
    finally:
        db.close()


def seed_directory_if_empty() -> None:
    """Seeds leadership, curators, department heads, and all 68+ circles once from seed_directory.json."""
    seed_path = Path(__file__).parent / "seed_directory.json"
    if not seed_path.exists():
        return
    data = json.loads(seed_path.read_text(encoding="utf-8"))
    db = SessionLocal()
    try:
        if db.query(DirectoryOfficial).count() == 0:
            for item in data.get("officials", []):
                db.add(DirectoryOfficial(**item))
        if db.query(CircleDirectory).count() == 0:
            for item in data.get("circles", []):
                db.add(CircleDirectory(**item))
        db.commit()
    finally:
        db.close()


@app.on_event("startup")
async def on_startup() -> None:
    init_db()
    seed_initial_accounts()
    seed_directory_if_empty()
    if settings.telegram_bot_token and settings.public_base_url.startswith("https://"):
        webhook_url = f"{settings.public_base_url.rstrip('/')}/api/telegram/webhook"
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                await client.post(
                    f"https://api.telegram.org/bot{settings.telegram_bot_token}/setWebhook",
                    json={"url": webhook_url},
                )
        except Exception:
            pass


async def notify_telegram_admin(text_msg: str) -> None:
    if not (settings.telegram_bot_token and settings.telegram_admin_chat_id):
        return
    url = f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            await client.post(
                url,
                json={
                    "chat_id": settings.telegram_admin_chat_id,
                    "text": text_msg,
                    "parse_mode": "HTML",
                },
            )
    except Exception:
        pass


# ==============================================================================
# REQUEST SCHEMAS
# ==============================================================================
class LoginRequest(BaseModel):
    username: str
    password: str


class QrLoginRequest(BaseModel):
    qr_token: str


class AdminUserCreate(BaseModel):
    username: str
    password: str
    full_name: str
    role: str  # student | elder | curator | admin
    union_code: Optional[str] = None
    department_code: Optional[str] = None
    faculty_course: Optional[str] = None
    telegram_username: Optional[str] = None
    notes: Optional[str] = None


class AdminUserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None
    union_code: Optional[str] = None
    department_code: Optional[str] = None
    faculty_course: Optional[str] = None
    notes: Optional[str] = None


class ProfileUpdateRequest(BaseModel):
    orcid: Optional[str] = None
    telegram_username: Optional[str] = None
    new_password: Optional[str] = None


class ApplicationCreate(BaseModel):
    kind: str  # circle | active
    target_id: str
    target_name: str
    recipient_name: Optional[str] = None
    student_name: str
    course_faculty: str
    telegram: str
    email: Optional[str] = None
    motivation: Optional[str] = None


class ApplicationStatusUpdate(BaseModel):
    status: str  # new | approved | rejected


class MonthlyReportCreate(BaseModel):
    report_month: Optional[str] = None
    union_name: Optional[str] = None
    department_name: Optional[str] = None
    meeting_date_location: str
    topic: str
    speakers_and_attendance: str
    social_link: Optional[str] = None


class TokenGenerateRequest(BaseModel):
    department_prefix: str = "SURG"
    department_code: str = "SURG-HEPATO"


class CertificateCreate(BaseModel):
    holder_name: str
    event_or_status: str
    credits_hours: Optional[str] = "0.5 ECTS / 15 год."


class OfficialUpsert(BaseModel):
    category: str = "other"  # leadership | department | curator | other
    ref_key: Optional[str] = None
    position_title: str
    union_name: Optional[str] = None
    full_name: str
    course_faculty: Optional[str] = None
    telegram_handle: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    notes: Optional[str] = None


class CircleUpsert(BaseModel):
    slug: Optional[str] = None
    union_key: str = "surgical"
    union_name: Optional[str] = None
    name: str
    circle_type: str = "СНГ"
    level: str = "Клінічна практика (4–6 курси)"
    head_of_dept: Optional[str] = None
    supervisor: Optional[str] = None
    elder_name: str
    elder_course: Optional[str] = None
    elder_telegram: Optional[str] = "@GurtkyNMU"
    elder_phone: Optional[str] = None
    elder_email: Optional[str] = None
    clinical_base: Optional[str] = None
    schedule: Optional[str] = "Щомісяця за графіком кафедри"
    description: Optional[str] = None


UNION_NAMES_MAP = {
    "surgical": "Хірургічна спілка",
    "internal": "Спілка внутрішньої медицини",
    "biomedical": "Спілка фундаментальних дисциплін",
    "diagnostic": "Діагностично-лабораторна спілка",
    "maternal": "Педіатрично-акушерська спілка",
    "mental_public": "Спілка психічного здоров’я та Public Health",
    "dental": "Стоматологічний кластер",
    "pharmacy": "Фармацевтичний кластер",
}

OFFICIAL_CAT_LABELS = {
    "leadership": "Рада СНТ (Керівництво)",
    "department": "Голова відділу СНТ",
    "curator": "Куратор Спілки",
    "other": "Інша посадова особа",
}


def serialize_official(o: DirectoryOfficial) -> dict:
    return {
        "id": o.id,
        "category": o.category,
        "ref_key": o.ref_key,
        "position_title": o.position_title,
        "union_name": o.union_name,
        "full_name": o.full_name,
        "course_faculty": o.course_faculty,
        "telegram_handle": o.telegram_handle,
        "phone": o.phone,
        "email": o.email,
        "notes": o.notes,
    }


def serialize_circle(c: CircleDirectory) -> dict:
    tg_handle = (c.elder_telegram or "@GurtkyNMU").strip()
    tg_url = tg_handle if tg_handle.startswith("http") else f"https://t.me/{tg_handle.lstrip('@')}"
    elder_display = f"{c.elder_name} ({c.elder_course})" if c.elder_course else c.elder_name
    return {
        "id": c.id,
        "slug": c.slug,
        "union_key": c.union_key,
        "union_name": c.union_name,
        "name": c.name,
        "circle_type": c.circle_type,
        "level": c.level,
        "head_of_dept": c.head_of_dept,
        "supervisor": c.supervisor,
        "elder_name": c.elder_name,
        "elder_course": c.elder_course,
        "elder_display": elder_display,
        "elder_telegram": tg_handle,
        "elder_telegram_url": tg_url,
        "elder_phone": c.elder_phone,
        "elder_email": c.elder_email,
        "clinical_base": c.clinical_base,
        "schedule": c.schedule,
        "description": c.description,
    }


# ==============================================================================
# PUBLIC ENDPOINTS (NO LOGIN NEEDED — OPEN FOR ALL VISITORS & APPLICANTS)
# ==============================================================================
@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "auth_mode": "personal_rbac_accounts",
        "cloud_storage_ready": is_storage_configured(),
        "telegram_bot_ready": bool(settings.telegram_bot_token),
    }


@app.get("/api/public/catalog")
def public_live_catalog(db: Session = Depends(get_db)):
    """Public live directory synced from Admin edits: updates circles, elders & department heads across the entire site."""
    circles = db.query(CircleDirectory).order_by(CircleDirectory.id.asc()).all()
    officials = db.query(DirectoryOfficial).order_by(DirectoryOfficial.id.asc()).all()
    return {
        "circles": [serialize_circle(c) for c in circles],
        "officials": [
            {
                "id": o.id,
                "category": o.category,
                "ref_key": o.ref_key,
                "position_title": o.position_title,
                "union_name": o.union_name,
                "full_name": o.full_name,
                "course_faculty": o.course_faculty,
                "telegram_handle": o.telegram_handle,
                "email": o.email,
            }
            for o in officials
        ],
    }


@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    uname = req.username.strip().lower()
    user = db.query(User).filter(User.username == uname).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Невірний логін або пароль")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Цей персональний акаунт вимкнено адміністратором СНТ")
    return {
        "access_token": issue_jwt(user),
        "user": serialize_user(user),
    }


@app.post("/api/auth/qr-login")
def login_with_qr(req: QrLoginRequest, db: Session = Depends(get_db)):
    """Logs a user in instantly after scanning their personal QR code issued by Admin."""
    try:
        payload = jwt.decode(req.qr_token.strip(), settings.jwt_secret, algorithms=["HS256"])
        if payload.get("purpose") != "qr_login":
            raise ValueError("invalid purpose")
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(status_code=401, detail="QR-код для входу застарів або недійсний. Попросіть адміністратора згенерувати новий QR.")

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=403, detail="Цей акаунт вимкнено або видалено адміністратором СНТ.")
    return {
        "access_token": issue_jwt(user),
        "user": serialize_user(user),
    }


@app.get("/api/qr/login-image")
def render_login_qr_png(token: str = Query(...)):
    """Renders a crisp scannable PNG QR code for instant login into cabinet.html."""
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        if payload.get("purpose") != "qr_login":
            raise ValueError("invalid")
    except Exception:
        raise HTTPException(status_code=400, detail="Недійсний QR-токен")
    login_url = f"{PORTAL_PUBLIC_URL.rstrip('/')}/cabinet.html?qr_login={quote(token, safe='')}"
    img = qrcode.make(login_url)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="image/png",
        headers={"Content-Disposition": 'inline; filename="kysil_login_qr.png"'},
    )


@app.post("/api/applications")
async def create_application(payload: ApplicationCreate, db: Session = Depends(get_db)):
    """Public endpoint: anyone wishing to join a circle or SNT Active can submit without an account."""
    record = Application(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)

    label = "Науковий гурток (СНГ)" if payload.kind == "circle" else "Актив відділу СНТ"
    await notify_telegram_admin(
        f"📥 <b>Нова заявка ({label})</b>\n"
        f"👤 {payload.student_name} ({payload.course_faculty})\n"
        f"🏛 {payload.target_name}\n"
        f"📩 Отримувач: {payload.recipient_name or 'Рада СНТ'}\n"
        f"💬 Telegram: {payload.telegram}"
    )
    return {"id": record.id, "status": "created"}


@app.get("/api/verify/{cert_code}")
def verify_certificate(cert_code: str, db: Session = Depends(get_db)):
    cert = db.query(Certificate).filter(Certificate.cert_code == cert_code.upper()).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Сертифікат не знайдено у реєстрі СНТ")
    return {
        "valid": True,
        "cert_code": cert.cert_code,
        "holder_name": cert.holder_name,
        "event_or_status": cert.event_or_status,
        "credits_hours": cert.credits_hours,
        "issued_at": cert.issued_at.isoformat() if cert.issued_at else None,
    }


@app.get("/api/verify/{cert_code}/qr.png")
def certificate_qr_png(cert_code: str):
    verify_url = f"{settings.public_base_url.rstrip('/')}/api/verify/{cert_code.upper()}"
    img = qrcode.make(verify_url)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png")


# ==============================================================================
# AUTHENTICATED PERSONAL CABINET ENDPOINTS (STRICT ROLE-BASED ACCESS)
# ==============================================================================
@app.get("/api/auth/me")
def get_me(user: User = Depends(get_current_user)):
    return {"user": serialize_user(user)}


@app.patch("/api/me")
def update_my_profile(
    req: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if req.orcid is not None:
        user.orcid = req.orcid.strip()
    if req.telegram_username is not None:
        user.telegram_username = req.telegram_username.strip()
    if req.new_password:
        if len(req.new_password) < 6:
            raise HTTPException(status_code=400, detail="Пароль має містити щонайменше 6 символів")
        user.password_hash = hash_password(req.new_password)
    db.commit()
    db.refresh(user)
    return {"user": serialize_user(user)}


@app.get("/api/applications")
def list_applications(
    kind: Optional[str] = None,
    user: User = Depends(require_roles("elder", "curator", "admin")),
    db: Session = Depends(get_db),
):
    q = db.query(Application)
    if user.role == "elder":
        q = q.filter(Application.kind == "circle")
    elif kind:
        q = q.filter(Application.kind == kind)
    rows = q.order_by(Application.created_at.desc()).limit(150).all()
    return [
        {
            "id": r.id,
            "kind": r.kind,
            "target_id": r.target_id,
            "target_name": r.target_name,
            "recipient_name": r.recipient_name,
            "student_name": r.student_name,
            "course_faculty": r.course_faculty,
            "telegram": r.telegram,
            "email": r.email,
            "motivation": r.motivation,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@app.patch("/api/applications/{app_id}")
def update_application_status(
    app_id: int,
    payload: ApplicationStatusUpdate,
    user: User = Depends(require_roles("elder", "curator", "admin")),
    db: Session = Depends(get_db),
):
    if payload.status not in ("new", "approved", "rejected"):
        raise HTTPException(status_code=400, detail="Некоректний статус заявки")
    rec = db.query(Application).filter(Application.id == app_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Заявку не знайдено")
    rec.status = payload.status
    db.commit()
    return {"id": rec.id, "status": rec.status}


@app.post("/api/reports")
async def submit_monthly_report(
    payload: MonthlyReportCreate,
    user: User = Depends(require_roles("elder", "curator", "admin")),
    db: Session = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    month = payload.report_month or f"{now:%Y-%m}"
    traffic_status = "green" if now.day <= 5 else "yellow"
    dept_name = payload.department_name or user.department_code or "Кафедра СНГ"
    union_name = payload.union_name or user.union_code or "Спілка СНТ"

    report = MonthlyReport(
        report_month=month,
        union_name=union_name,
        department_name=dept_name,
        meeting_date_location=payload.meeting_date_location,
        topic=payload.topic,
        speakers_and_attendance=payload.speakers_and_attendance,
        social_link=payload.social_link,
        submitted_by=f"{user.full_name} ({user.username})",
        status=traffic_status,
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    await notify_telegram_admin(
        f"🟢 <b>Звіт СНГ подано ({month})</b>\n"
        f"🏛 {dept_name} ({union_name})\n"
        f"👤 {user.full_name}\n"
        f"📚 {payload.topic}\n"
        f"👥 {payload.speakers_and_attendance}"
    )
    return {"id": report.id, "status": report.status, "report_month": report.report_month}


@app.get("/api/reports")
def list_reports(
    month: Optional[str] = None,
    user: User = Depends(require_roles("elder", "curator", "admin")),
    db: Session = Depends(get_db),
):
    q = db.query(MonthlyReport)
    if month:
        q = q.filter(MonthlyReport.report_month == month)
    if user.role == "curator" and user.union_code:
        q = q.filter(MonthlyReport.union_name == user.union_code)
    elif user.role == "elder" and user.department_code:
        q = q.filter(MonthlyReport.department_name == user.department_code)
    rows = q.order_by(MonthlyReport.created_at.desc()).limit(200).all()
    return [
        {
            "id": r.id,
            "report_month": r.report_month,
            "union_name": r.union_name,
            "department_name": r.department_name,
            "meeting_date_location": r.meeting_date_location,
            "topic": r.topic,
            "speakers_and_attendance": r.speakers_and_attendance,
            "submitted_by": r.submitted_by,
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@app.post("/api/files/upload")
async def upload_file(
    file: UploadFile = File(...),
    category: str = Form("annual_plan"),
    user: User = Depends(require_roles("elder", "curator", "admin")),
    db: Session = Depends(get_db),
):
    data = await file.read()
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Максимальний розмір файлу — 20 МБ")
    try:
        object_key, public_url = upload_bytes_to_cloud(
            data=data,
            original_filename=file.filename or "document.pdf",
            category=category,
            content_type=file.content_type or "application/octet-stream",
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    rec = StoredFile(
        category=category,
        original_filename=file.filename or "document.pdf",
        object_key=object_key,
        public_url=public_url,
        content_type=file.content_type,
        size_bytes=len(data),
        uploaded_by=user.username,
    )
    db.add(rec)
    db.commit()
    return {
        "id": rec.id,
        "filename": rec.original_filename,
        "object_key": rec.object_key,
        "url": rec.public_url,
    }


@app.get("/api/files")
def list_uploaded_files(
    user: User = Depends(require_roles("elder", "curator", "admin")),
    db: Session = Depends(get_db),
):
    q = db.query(StoredFile)
    if user.role == "elder":
        q = q.filter(StoredFile.uploaded_by == user.username)
    rows = q.order_by(StoredFile.created_at.desc()).limit(50).all()
    return [
        {
            "id": f.id,
            "category": f.category,
            "filename": f.original_filename,
            "uploaded_by": f.uploaded_by,
            "size_bytes": f.size_bytes,
            "created_at": f.created_at.isoformat() if f.created_at else None,
        }
        for f in rows
    ]


# ==============================================================================
# ADMIN-ONLY ACCOUNT MANAGEMENT & EXECUTIVE TOOLS (ROLE = admin)
# ==============================================================================
@app.get("/api/admin/users")
def admin_list_users(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(User).order_by(User.id.asc()).all()
    return [serialize_user(u) for u in rows]


@app.post("/api/admin/users")
def admin_create_user(
    req: AdminUserCreate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    uname = req.username.strip().lower()
    if len(uname) < 3:
        raise HTTPException(status_code=400, detail="Логін має містити щонайменше 3 символи")
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Пароль має містити щонайменше 6 символів")
    if req.role not in ("student", "elder", "curator", "admin"):
        raise HTTPException(status_code=400, detail="Невідома роль (дозволено: student, elder, curator, admin)")
    if db.query(User).filter(User.username == uname).first():
        raise HTTPException(status_code=409, detail=f"Логін '{uname}' вже існує")

    user = User(
        username=uname,
        password_hash=hash_password(req.password),
        is_active=True,
        full_name=req.full_name.strip(),
        role=req.role,
        union_code=req.union_code,
        department_code=req.department_code,
        faculty_course=req.faculty_course,
        telegram_username=req.telegram_username,
        notes=req.notes,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    qr = issue_qr_login_bundle(user)
    return {"user": serialize_user(user), "qr": qr}


@app.post("/api/admin/users/{user_id}/qr")
def admin_generate_user_qr(
    user_id: int,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Акаунт не знайдено")
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Спочатку увімкніть цей акаунт, щоб видати QR для входу")
    return {"user": serialize_user(user), "qr": issue_qr_login_bundle(user)}


@app.get("/api/admin/view-links")
def get_readable_database_links(
    user: User = Depends(require_roles("curator", "admin")),
):
    """Returns direct human-readable HTML table links for viewing SNT databases in any browser."""
    vtok = issue_view_token(user, days=7)
    base = settings.public_base_url.rstrip("/")
    q = quote(vtok, safe="")
    links = [
        {
            "key": "applications",
            "title": "Усі заявки студентів (Гуртки та Актив)",
            "desc": "Зручна таблиця всіх анкет із сайту зі статусами та контактами Telegram",
            "url": f"{base}/api/views/applications?token={q}",
        },
        {
            "key": "reports",
            "title": "Звіти гуртків («Світлофор» кафедр)",
            "desc": "Повна історія щомісячних звітів старост із датами, темами та присутніми",
            "url": f"{base}/api/views/reports?token={q}",
        },
        {
            "key": "files",
            "title": "Архів документів та планів кафедр",
            "desc": "Завантажені PDF-скани планів із прямими кнопками для відкриття та скачування",
            "url": f"{base}/api/views/files?token={q}",
        },
        {
            "key": "certificates",
            "title": "Реєстр виданих сертифікатів",
            "desc": "Перелік усіх іменних сертифікатів СНТ із кодами та QR-посиланнями",
            "url": f"{base}/api/views/certificates?token={q}",
        },
    ]
    if user.role == "admin":
        links.insert(
            0,
            {
                "key": "circles",
                "title": "Реєстр усіх гуртків і старост СНГ",
                "desc": "Повний перелік кафедр, старост, курсів і контактів (можна додавати та видаляти гуртки)",
                "url": f"{base}/api/views/circles?token={q}",
            },
        )
        links.insert(
            0,
            {
                "key": "directory",
                "title": "Контакти керівництва, голів відділів і кураторів",
                "desc": "ПІБ, посади, курси, Telegram, телефони та пошти всіх посадових осіб СНТ",
                "url": f"{base}/api/views/directory?token={q}",
            },
        )
        links.insert(
            0,
            {
                "key": "users",
                "title": "База виданих акаунтів СНТ",
                "desc": "Хто має доступ до кабінетів, яка роль, кафедра та статус (активний / вимкнено)",
                "url": f"{base}/api/views/users?token={q}",
            },
        )
    return {"links": links, "expires_days": 7}


def _render_readable_table_html(
    title: str,
    subtitle: str,
    columns: list[str],
    rows_html: str,
    count: int,
    add_form_html: str = "",
    token: str = "",
) -> str:
    th_html = "".join(
        f'<th class="{"no-print" if c == "Дії" else ""}">{html_lib.escape(c)}</th>'
        for c in columns
    )
    body_html = rows_html or f'<tr><td colspan="{len(columns)}" style="text-align:center;color:#5f5f5d;padding:2rem;">Записів поки немає</td></tr>'
    add_btn = '<button type="button" class="btn" onclick="toggleAddPanel()">+ Додати вручну</button>' if add_form_html else ""
    safe_tok_js = token.replace("\\", "\\\\").replace("'", "\\'")
    return f"""<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html_lib.escape(title)} — СНТ ім. О.А. Киселя</title>
  <style>
    :root {{ --bg:#d3d3d1; --card:#f3f3f1; --ink:#0c0c0c; --muted:#5f5f5d; --line:rgba(12,12,12,0.16); --red:#e3140c; }}
    * {{ box-sizing: border-box; }}
    body {{ margin:0; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:var(--bg); color:var(--ink); padding: 1.5rem; }}
    .wrap {{ max-width: 1260px; margin: 0 auto; }}
    .top {{ background:var(--ink); color:#f3f3f1; border-radius:24px; padding:1.45rem 1.75rem; margin-bottom:1.15rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; }}
    h1 {{ margin:0 0 0.25rem; font-size:1.4rem; text-transform:uppercase; letter-spacing:-0.01em; }}
    .sub {{ margin:0; color:#9b9b99; font-size:0.86rem; }}
    .tools {{ display:flex; gap:0.55rem; flex-wrap:wrap; align-items:center; }}
    input.search {{ padding:0.55rem 1rem; border:1px solid rgba(243,243,241,0.22); background:#1b1b1b; color:#f3f3f1; border-radius:999px; font-size:0.84rem; min-width:210px; }}
    .btn {{ padding:0.52rem 1rem; border-radius:999px; border:1px solid rgba(12,12,12,0.25); background:#f3f3f1; color:var(--ink); font-weight:700; font-size:0.76rem; text-transform:uppercase; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center; gap:0.35rem; white-space:nowrap; }}
    .btn:hover {{ background:#ffffff; }}
    .btn.primary {{ background:var(--red); border-color:var(--red); color:#f3f3f1; }}
    .btn.primary:hover {{ background:#b80f08; }}
    .btn.danger {{ background:#fde8e7; border-color:#fca5a5; color:#991b1b; padding:0.36rem 0.72rem; font-size:0.72rem; }}
    .btn.danger:hover {{ background:#e3140c; border-color:#e3140c; color:#fff; }}
    .btn.sm {{ padding:0.36rem 0.72rem; font-size:0.72rem; }}
    .add-panel {{ display:none; background:var(--card); border:2px solid var(--ink); border-radius:20px; padding:1.35rem 1.5rem; margin-bottom:1.15rem; }}
    .add-panel.open {{ display:block; }}
    .add-grid {{ display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:0.75rem; margin-bottom:0.9rem; }}
    .add-field label {{ display:block; font-size:0.74rem; font-weight:700; text-transform:uppercase; color:var(--muted); margin-bottom:0.25rem; }}
    .add-field input, .add-field select {{ width:100%; padding:0.55rem 0.8rem; border:1px solid rgba(12,12,12,0.25); border-radius:10px; background:#fff; color:var(--ink); font-size:0.86rem; font-family:inherit; }}
    .card {{ background:var(--card); border:1px solid var(--line); border-radius:20px; overflow:auto; }}
    table {{ width:100%; border-collapse:collapse; font-size:0.86rem; }}
    th {{ text-align:left; background:#c2c2c0; color:#0c0c0c; font-weight:700; text-transform:uppercase; font-size:0.74rem; letter-spacing:0.04em; padding:0.88rem 0.95rem; border-bottom:1px solid var(--line); white-space:nowrap; }}
    td {{ padding:0.82rem 0.95rem; border-bottom:1px solid var(--line); vertical-align:middle; }}
    tr:last-child td {{ border-bottom:none; }}
    tr:hover td {{ background:#ffffff; }}
    .actions-cell {{ display:flex; gap:0.4rem; flex-wrap:wrap; align-items:center; }}
    .pill {{ display:inline-block; padding:0.2rem 0.62rem; border-radius:999px; font-size:0.73rem; font-weight:700; white-space:nowrap; }}
    .pill.green {{ background:#e6f4ee; color:#065f46; border:1px solid #86efac; }}
    .pill.yellow {{ background:#fef3c7; color:#92400e; border:1px solid #fcd34d; }}
    .pill.red {{ background:#fde8e7; color:#991b1b; border:1px solid #fca5a5; }}
    .pill.blue {{ background:#0c0c0c; color:#f3f3f1; }}
    @media print {{ body {{ background:#fff; padding:0; }} .tools, .add-panel, .no-print {{ display:none !important; }} .top,.card {{ border:none; }} }}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div>
        <h1>{html_lib.escape(title)}</h1>
        <p class="sub">{html_lib.escape(subtitle)} • Усього записів: <strong id="row-count">{count}</strong></p>
      </div>
      <div class="tools">
        <input type="search" class="search" id="tbl-search" placeholder="Пошук по таблиці..." oninput="filterRows(this.value)">
        {add_btn}
        <button type="button" class="btn primary" onclick="window.print()">🖨️ Друкувати / PDF</button>
      </div>
    </div>
    {add_form_html}
    <div class="card">
      <table>
        <thead><tr>{th_html}</tr></thead>
        <tbody id="tbl-body">{body_html}</tbody>
      </table>
    </div>
  </div>
  <script>
    const VIEW_TOKEN = '{safe_tok_js}';
    function toggleAddPanel() {{
      const p = document.getElementById('add-panel');
      if (p) p.classList.toggle('open');
    }}
    function filterRows(q) {{
      const s = q.trim().toLowerCase();
      document.querySelectorAll('#tbl-body tr').forEach(tr => {{
        tr.style.display = tr.textContent.toLowerCase().includes(s) ? '' : 'none';
      }});
    }}
    async function deleteRecord(kind, id, label) {{
      if (!confirm('Видалити запис «' + label + '» назавжди?')) return;
      const res = await fetch(`/api/views/${{kind}}/${{id}}?token=${{encodeURIComponent(VIEW_TOKEN)}}`, {{ method: 'DELETE' }});
      if (!res.ok) {{
        const t = await res.text();
        alert('Помилка видалення: ' + t);
        return;
      }}
      location.reload();
    }}
    async function submitAddForm(e, kind) {{
      e.preventDefault();
      const form = e.target;
      const btn = form.querySelector('button[type="submit"]');
      if (btn) {{ btn.disabled = true; btn.textContent = 'Зберігаємо...'; }}
      try {{
        let res;
        if (kind === 'files') {{
          const fd = new FormData(form);
          res = await fetch(`/api/views/files?token=${{encodeURIComponent(VIEW_TOKEN)}}`, {{ method: 'POST', body: fd }});
        }} else {{
          const fd = new FormData(form);
          const payload = Object.fromEntries(fd.entries());
          res = await fetch(`/api/views/${{kind}}?token=${{encodeURIComponent(VIEW_TOKEN)}}`, {{
            method: 'POST',
            headers: {{ 'Content-Type': 'application/json' }},
            body: JSON.stringify(payload)
          }});
        }}
        if (!res.ok) {{
          const d = await res.json().catch(() => ({{}}));
          throw new Error(d.detail || 'Не вдалося додати запис');
        }}
        location.reload();
      }} catch (err) {{
        alert(err.message);
        if (btn) {{ btn.disabled = false; btn.textContent = 'Зберегти запис'; }}
      }}
    }}
  </script>
</body>
</html>"""


@app.get("/api/views/users", response_class=HTMLResponse)
def view_users_table(token: str = Query(...), db: Session = Depends(get_db)):
    me = verify_view_token(token, db, allowed_roles=("admin",))
    users = db.query(User).order_by(User.id.asc()).all()
    rows = []
    for u in users:
        st_pill = '<span class="pill green">Активний</span>' if u.is_active else '<span class="pill red">Вимкнено</span>'
        del_btn = (
            f'<button type="button" class="btn danger" onclick="deleteRecord(\'users\', {u.id}, \'{html_lib.escape(u.username or u.full_name)}\')">🗑️ Видалити</button>'
            if u.id != me.id else '<span style="font-size:0.75rem;color:#5f5f5d;">Ваш акаунт</span>'
        )
        rows.append(
            f"<tr>"
            f"<td><strong>{html_lib.escape(u.full_name)}</strong></td>"
            f"<td><code>{html_lib.escape(u.username or '')}</code></td>"
            f'<td><span class="pill blue">{html_lib.escape(ROLE_TITLES_UK.get(u.role, u.role))}</span></td>'
            f"<td>{html_lib.escape(u.union_code or '—')}</td>"
            f"<td>{html_lib.escape(u.department_code or '—')}</td>"
            f"<td>{st_pill}</td>"
            f'<td class="no-print"><div class="actions-cell">{del_btn}</div></td>'
            f"</tr>"
        )
    add_form = """
    <div id="add-panel" class="add-panel no-print">
      <form onsubmit="submitAddForm(event, 'users')">
        <div class="add-grid">
          <div class="add-field"><label>ПІБ *</label><input name="full_name" required placeholder="Коваленко Олена"></div>
          <div class="add-field"><label>Логін *</label><input name="username" required placeholder="elder_neuro"></div>
          <div class="add-field"><label>Пароль *</label><input name="password" required minlength="6" placeholder="Мін. 6 символів"></div>
          <div class="add-field"><label>Повноваження *</label>
            <select name="role">
              <option value="elder">Староста гуртка</option>
              <option value="curator">Куратор Спілки</option>
              <option value="student">Дійсний член СНТ</option>
              <option value="admin">Рада СНТ (Адмін)</option>
            </select>
          </div>
          <div class="add-field"><label>Спілка</label><input name="union_code" placeholder="Хірургічна спілка"></div>
          <div class="add-field"><label>Кафедра / Відділ</label><input name="department_code" placeholder="Кафедра нейрохірургії"></div>
        </div>
        <button type="submit" class="btn primary">Зберегти запис</button>
      </form>
    </div>"""
    return _render_readable_table_html(
        "База виданих акаунтів СНТ ім. О.А. Киселя",
        "Перелік усіх персональних доступів та повноважень",
        ["ПІБ", "Логін", "Повноваження", "Спілка", "Кафедра / Відділ", "Статус", "Дії"],
        "".join(rows),
        len(users),
        add_form_html=add_form,
        token=token,
    )


@app.post("/api/views/users")
def view_add_user(req: AdminUserCreate, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("admin",))
    uname = req.username.strip().lower()
    if db.query(User).filter(User.username == uname).first():
        raise HTTPException(status_code=409, detail=f"Логін '{uname}' вже існує")
    u = User(
        username=uname,
        password_hash=hash_password(req.password),
        is_active=True,
        full_name=req.full_name.strip(),
        role=req.role if req.role in ("student", "elder", "curator", "admin") else "student",
        union_code=req.union_code,
        department_code=req.department_code,
    )
    db.add(u)
    db.commit()
    return {"id": u.id}


@app.delete("/api/views/users/{user_id}")
def view_delete_user(user_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    me = verify_view_token(token, db, allowed_roles=("admin",))
    if user_id == me.id:
        raise HTTPException(status_code=400, detail="Не можна видалити власний акаунт")
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Не знайдено")
    db.delete(u)
    db.commit()
    return {"deleted": user_id}


@app.get("/api/views/applications", response_class=HTMLResponse)
def view_applications_table(token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    apps = db.query(Application).order_by(Application.created_at.desc()).all()
    rows = []
    for a in apps:
        kind_lbl = "Науковий гурток" if a.kind == "circle" else "Актив СНТ"
        st_map = {
            "approved": '<span class="pill green">Прийнято</span>',
            "rejected": '<span class="pill red">Відхилено</span>',
            "new": '<span class="pill yellow">Нова</span>',
        }
        dt = a.created_at.strftime("%d.%m.%Y %H:%M") if a.created_at else "—"
        rows.append(
            f"<tr>"
            f"<td>{dt}</td>"
            f'<td><span class="pill blue">{kind_lbl}</span></td>'
            f"<td><strong>{html_lib.escape(a.student_name)}</strong><br><small style='color:#5f5f5d'>{html_lib.escape(a.course_faculty)}</small></td>"
            f"<td>{html_lib.escape(a.target_name)}</td>"
            f"<td>{html_lib.escape(a.telegram)}<br><small style='color:#5f5f5d'>{html_lib.escape(a.email or '')}</small></td>"
            f"<td>{html_lib.escape(a.motivation or '—')}</td>"
            f"<td>{st_map.get(a.status, st_map['new'])}</td>"
            f'<td class="no-print"><div class="actions-cell"><button type="button" class="btn danger" onclick="deleteRecord(\'applications\', {a.id}, \'{html_lib.escape(a.student_name)}\')">🗑️ Видалити</button></div></td>'
            f"</tr>"
        )
    add_form = """
    <div id="add-panel" class="add-panel no-print">
      <form onsubmit="submitAddForm(event, 'applications')">
        <div class="add-grid">
          <div class="add-field"><label>ПІБ студента *</label><input name="student_name" required placeholder="Іваненко Петро"></div>
          <div class="add-field"><label>Курс і факультет *</label><input name="course_faculty" required placeholder="Мед. №1, 3 курс"></div>
          <div class="add-field"><label>Напрям *</label>
            <select name="kind"><option value="circle">Науковий гурток (СНГ)</option><option value="active">Актив СНТ</option></select>
          </div>
          <div class="add-field"><label>Гурток або відділ *</label><input name="target_name" required placeholder="Кафедра хірургії №1"></div>
          <div class="add-field"><label>Telegram *</label><input name="telegram" required placeholder="@username"></div>
          <div class="add-field"><label>Коментар</label><input name="motivation" placeholder="Додано вручну"></div>
        </div>
        <button type="submit" class="btn primary">Зберегти запис</button>
      </form>
    </div>"""
    return _render_readable_table_html(
        "Реєстр заявок студентів (СНГ та Актив СНТ)",
        "Усі анкети, подані через сайт або додані вручну",
        ["Дата", "Напрям", "Студент", "Гурток / Відділ", "Контакти", "Коментар", "Статус", "Дії"],
        "".join(rows),
        len(apps),
        add_form_html=add_form,
        token=token,
    )


@app.post("/api/views/applications")
async def view_add_application(request: Request, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    data = await request.json()
    rec = Application(
        kind=data.get("kind") or "circle",
        target_id="manual",
        target_name=(data.get("target_name") or "").strip(),
        student_name=(data.get("student_name") or "").strip(),
        course_faculty=(data.get("course_faculty") or "").strip(),
        telegram=(data.get("telegram") or "").strip(),
        motivation=(data.get("motivation") or "").strip() or None,
    )
    db.add(rec)
    db.commit()
    return {"id": rec.id}


@app.delete("/api/views/applications/{app_id}")
def view_delete_application(app_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    rec = db.query(Application).filter(Application.id == app_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Заявку не знайдено")
    db.delete(rec)
    db.commit()
    return {"deleted": app_id}


@app.get("/api/views/reports", response_class=HTMLResponse)
def view_reports_table(token: str = Query(...), db: Session = Depends(get_db)):
    user = verify_view_token(token, db, allowed_roles=("curator", "admin"))
    q = db.query(MonthlyReport)
    if user.role == "curator" and user.union_code:
        q = q.filter(MonthlyReport.union_name == user.union_code)
    reps = q.order_by(MonthlyReport.created_at.desc()).all()
    rows = []
    for r in reps:
        pill = '<span class="pill green">Вчасно (до 5 числа)</span>' if r.status == "green" else '<span class="pill yellow">Після 5 числа</span>'
        link_html = f'<a href="{html_lib.escape(r.social_link)}" target="_blank">Відкрити ↗</a>' if r.social_link else "—"
        rows.append(
            f"<tr>"
            f"<td><strong>{html_lib.escape(r.report_month)}</strong></td>"
            f"<td>{html_lib.escape(r.union_name)}</td>"
            f"<td><strong>{html_lib.escape(r.department_name)}</strong></td>"
            f"<td>{html_lib.escape(r.meeting_date_location)}</td>"
            f"<td>{html_lib.escape(r.topic)}<br><small style='color:#5f5f5d'>{html_lib.escape(r.speakers_and_attendance)}</small></td>"
            f"<td>{link_html}</td>"
            f"<td>{pill}</td>"
            f'<td class="no-print"><div class="actions-cell"><button type="button" class="btn danger" onclick="deleteRecord(\'reports\', {r.id}, \'{html_lib.escape(r.department_name)}\')">🗑️ Видалити</button></div></td>'
            f"</tr>"
        )
    cur_month = datetime.now(timezone.utc).strftime("%Y-%m")
    add_form = f"""
    <div id="add-panel" class="add-panel no-print">
      <form onsubmit="submitAddForm(event, 'reports')">
        <div class="add-grid">
          <div class="add-field"><label>Місяць *</label><input name="report_month" value="{cur_month}" required></div>
          <div class="add-field"><label>Спілка *</label><input name="union_name" required placeholder="Хірургічна спілка"></div>
          <div class="add-field"><label>Кафедра / СНГ *</label><input name="department_name" required placeholder="Кафедра хірургії №1"></div>
          <div class="add-field"><label>Дата та база *</label><input name="meeting_date_location" required placeholder="18 числа, КМКЛ №10"></div>
          <div class="add-field"><label>Тема засідання *</label><input name="topic" required placeholder="Клінічний розбір / IMRAD"></div>
          <div class="add-field"><label>Доповіді та присутні *</label><input name="speakers_and_attendance" required placeholder="2 доповіді, 24 студенти"></div>
        </div>
        <button type="submit" class="btn primary">Зберегти запис</button>
      </form>
    </div>"""
    return _render_readable_table_html(
        "Зведена таблиця щомісячних звітів гуртків («Світлофор»)",
        "Актуальні звіти старост кафедр СНТ ім. О.А. Киселя",
        ["Місяць", "Спілка", "Кафедра / СНГ", "Дата та база", "Тема і присутні", "Фотозвіт", "Світлофор", "Дії"],
        "".join(rows),
        len(reps),
        add_form_html=add_form,
        token=token,
    )


@app.post("/api/views/reports")
async def view_add_report(request: Request, token: str = Query(...), db: Session = Depends(get_db)):
    user = verify_view_token(token, db, allowed_roles=("curator", "admin"))
    data = await request.json()
    now = datetime.now(timezone.utc)
    rep = MonthlyReport(
        report_month=(data.get("report_month") or f"{now:%Y-%m}").strip(),
        union_name=(data.get("union_name") or user.union_code or "Спілка СНТ").strip(),
        department_name=(data.get("department_name") or "").strip(),
        meeting_date_location=(data.get("meeting_date_location") or "").strip(),
        topic=(data.get("topic") or "").strip(),
        speakers_and_attendance=(data.get("speakers_and_attendance") or "").strip(),
        submitted_by=f"{user.full_name} (вручну)",
        status="green",
    )
    db.add(rep)
    db.commit()
    return {"id": rep.id}


@app.delete("/api/views/reports/{report_id}")
def view_delete_report(report_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    rep = db.query(MonthlyReport).filter(MonthlyReport.id == report_id).first()
    if not rep:
        raise HTTPException(status_code=404, detail="Звіт не знайдено")
    db.delete(rep)
    db.commit()
    return {"deleted": report_id}


@app.get("/api/views/files", response_class=HTMLResponse)
def view_files_table(token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    files = db.query(StoredFile).order_by(StoredFile.created_at.desc()).all()
    base = settings.public_base_url.rstrip("/")
    qtok = quote(token, safe="")
    rows = []
    for f in files:
        dt = f.created_at.strftime("%d.%m.%Y %H:%M") if f.created_at else "—"
        kb = max(1, round((f.size_bytes or 0) / 1024))
        dl_url = f"{base}/api/views/files/{f.id}/download?token={qtok}"
        rows.append(
            f"<tr>"
            f"<td>{dt}</td>"
            f"<td><strong>{html_lib.escape(f.original_filename)}</strong></td>"
            f"<td>{html_lib.escape(f.uploaded_by or '—')}</td>"
            f"<td>{kb} КБ</td>"
            f'<td class="no-print"><div class="actions-cell">'
            f'<a class="btn sm primary" href="{dl_url}" target="_blank">Відкрити ↗</a>'
            f'<button type="button" class="btn danger" onclick="deleteRecord(\'files\', {f.id}, \'{html_lib.escape(f.original_filename)}\')">🗑️ Видалити</button>'
            f'</div></td>'
            f"</tr>"
        )
    add_form = """
    <div id="add-panel" class="add-panel no-print">
      <form onsubmit="submitAddForm(event, 'files')">
        <div class="add-grid">
          <div class="add-field"><label>Файл (PDF / фото до 20 МБ) *</label><input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx" required></div>
          <div class="add-field"><label>Категорія</label>
            <select name="category"><option value="annual_plan">План роботи кафедри</option><option value="document">Офіційний документ</option><option value="report_photo">Фотозвіт</option></select>
          </div>
        </div>
        <button type="submit" class="btn primary">Завантажити в архів</button>
      </form>
    </div>"""
    return _render_readable_table_html(
        "Архів завантажених документів та планів кафедр",
        "Усі скани погоджень і документи СНТ",
        ["Дата", "Назва файлу", "Хто завантажив", "Розмір", "Дії"],
        "".join(rows),
        len(files),
        add_form_html=add_form,
        token=token,
    )


@app.post("/api/views/files")
async def view_upload_file(
    file: UploadFile = File(...),
    category: str = Form("document"),
    token: str = Query(...),
    db: Session = Depends(get_db),
):
    user = verify_view_token(token, db, allowed_roles=("curator", "admin"))
    data = await file.read()
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Максимум 20 МБ")
    object_key, public_url = upload_bytes_to_cloud(
        data=data,
        original_filename=file.filename or "document.pdf",
        category=category,
        content_type=file.content_type or "application/octet-stream",
    )
    rec = StoredFile(
        category=category,
        original_filename=file.filename or "document.pdf",
        object_key=object_key,
        public_url=public_url,
        content_type=file.content_type,
        size_bytes=len(data),
        uploaded_by=user.username,
    )
    db.add(rec)
    db.commit()
    return {"id": rec.id}


@app.delete("/api/views/files/{file_id}")
def view_delete_file(file_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    rec = db.query(StoredFile).filter(StoredFile.id == file_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Файл не знайдено")
    db.delete(rec)
    db.commit()
    return {"deleted": file_id}


@app.get("/api/views/files/{file_id}/download")
def download_stored_file(file_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    f = db.query(StoredFile).filter(StoredFile.id == file_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Файл не знайдено")
    fresh_url = generate_download_url(f.object_key, expires_seconds=3600) or f.public_url
    return RedirectResponse(url=fresh_url)


@app.get("/api/views/certificates", response_class=HTMLResponse)
def view_certificates_table(token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    certs = db.query(Certificate).order_by(Certificate.issued_at.desc()).all()
    base = settings.public_base_url.rstrip("/")
    rows = []
    for c in certs:
        dt = c.issued_at.strftime("%d.%m.%Y") if c.issued_at else "—"
        vurl = f"{base}/api/verify/{c.cert_code}"
        qrurl = f"{vurl}/qr.png"
        rows.append(
            f"<tr>"
            f"<td><code><strong>{html_lib.escape(c.cert_code)}</strong></code></td>"
            f"<td><strong>{html_lib.escape(c.holder_name)}</strong></td>"
            f"<td>{html_lib.escape(c.event_or_status)}</td>"
            f"<td>{html_lib.escape(c.credits_hours or '—')}</td>"
            f"<td>{dt}</td>"
            f'<td><a class="btn sm" href="{qrurl}" target="_blank">QR ↗</a></td>'
            f'<td class="no-print"><div class="actions-cell"><button type="button" class="btn danger" onclick="deleteRecord(\'certificates\', {c.id}, \'{html_lib.escape(c.cert_code)}\')">🗑️ Видалити</button></div></td>'
            f"</tr>"
        )
    add_form = """
    <div id="add-panel" class="add-panel no-print">
      <form onsubmit="submitAddForm(event, 'certificates')">
        <div class="add-grid">
          <div class="add-field"><label>ПІБ власника *</label><input name="holder_name" required placeholder="Шевченко Богдан Олександрович"></div>
          <div class="add-field"><label>Подія або статус *</label><input name="event_or_status" required placeholder="AYMSConf 2026 — Доповідач"></div>
          <div class="add-field"><label>Кредити / години</label><input name="credits_hours" value="0.5 ECTS / 15 год."></div>
        </div>
        <button type="submit" class="btn primary">Додати сертифікат і створити QR</button>
      </form>
    </div>"""
    return _render_readable_table_html(
        "Реєстр виданих сертифікатів СНТ",
        "Перевірені іменні сертифікати з QR-кодами",
        ["Код сертифіката", "Власник", "Подія / Статус", "Кредити", "Дата видачі", "QR-код", "Дії"],
        "".join(rows),
        len(certs),
        add_form_html=add_form,
        token=token,
    )


@app.post("/api/views/certificates")
async def view_add_certificate(request: Request, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    data = await request.json()
    cert_code = f"SNT-{datetime.now(timezone.utc).year}-{secrets.token_hex(3).upper()}"
    cert = Certificate(
        cert_code=cert_code,
        holder_name=(data.get("holder_name") or "").strip(),
        event_or_status=(data.get("event_or_status") or "").strip(),
        credits_hours=(data.get("credits_hours") or "0.5 ECTS / 15 год.").strip(),
    )
    db.add(cert)
    db.commit()
    return {"id": cert.id, "cert_code": cert_code}


@app.delete("/api/views/certificates/{cert_id}")
def view_delete_certificate(cert_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("curator", "admin"))
    cert = db.query(Certificate).filter(Certificate.id == cert_id).first()
    if not cert:
        raise HTTPException(status_code=404, detail="Сертифікат не знайдено")
    db.delete(cert)
    db.commit()
    return {"deleted": cert_id}


# ==============================================================================
# ADMIN CRUD & READABLE TABLES FOR OFFICIALS + CIRCLES DIRECTORY
# ==============================================================================
@app.get("/api/admin/officials")
def admin_list_officials(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(DirectoryOfficial).order_by(DirectoryOfficial.category.asc(), DirectoryOfficial.id.asc()).all()
    return [serialize_official(o) for o in rows]


@app.post("/api/admin/officials")
def admin_create_official(
    req: OfficialUpsert,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rec = DirectoryOfficial(**req.model_dump())
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"official": serialize_official(rec)}


@app.patch("/api/admin/officials/{official_id}")
def admin_update_official(
    official_id: int,
    req: OfficialUpsert,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rec = db.query(DirectoryOfficial).filter(DirectoryOfficial.id == official_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Посадову особу не знайдено")
    for k, v in req.model_dump().items():
        if k == "ref_key" and v is None:
            continue
        setattr(rec, k, v)
    db.commit()
    db.refresh(rec)
    return {"official": serialize_official(rec)}


@app.delete("/api/admin/officials/{official_id}")
def admin_delete_official(
    official_id: int,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rec = db.query(DirectoryOfficial).filter(DirectoryOfficial.id == official_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Запис не знайдено")
    db.delete(rec)
    db.commit()
    return {"deleted": official_id}


@app.get("/api/admin/circles")
def admin_list_circles(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(CircleDirectory).order_by(CircleDirectory.union_key.asc(), CircleDirectory.id.asc()).all()
    return [serialize_circle(c) for c in rows]


@app.post("/api/admin/circles")
def admin_create_circle(
    req: CircleUpsert,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    slug = (req.slug or "").strip() or f"{req.union_key}-{secrets.token_hex(3)}"
    if db.query(CircleDirectory).filter(CircleDirectory.slug == slug).first():
        slug = f"{slug}-{secrets.token_hex(2)}"
    data = req.model_dump()
    data["slug"] = slug
    data["union_name"] = req.union_name or UNION_NAMES_MAP.get(req.union_key, "Спілка СНТ")
    rec = CircleDirectory(**data)
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"circle": serialize_circle(rec)}


@app.patch("/api/admin/circles/{circle_id}")
def admin_update_circle(
    circle_id: int,
    req: CircleUpsert,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rec = db.query(CircleDirectory).filter(CircleDirectory.id == circle_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Гурток не знайдено")
    data = req.model_dump()
    data.pop("slug", None)
    data["union_name"] = req.union_name or UNION_NAMES_MAP.get(req.union_key, rec.union_name)
    for k, v in data.items():
        setattr(rec, k, v)
    db.commit()
    db.refresh(rec)
    return {"circle": serialize_circle(rec)}


@app.delete("/api/admin/circles/{circle_id}")
def admin_delete_circle(
    circle_id: int,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    rec = db.query(CircleDirectory).filter(CircleDirectory.id == circle_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Гурток не знайдено")
    db.delete(rec)
    db.commit()
    return {"deleted": circle_id}


@app.get("/api/views/directory", response_class=HTMLResponse)
def view_officials_table(token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("admin",))
    items = db.query(DirectoryOfficial).order_by(DirectoryOfficial.category.asc(), DirectoryOfficial.id.asc()).all()
    rows = []
    for o in items:
        cat_lbl = OFFICIAL_CAT_LABELS.get(o.category, o.category)
        contacts = " • ".join(x for x in [o.telegram_handle, o.phone, o.email] if x) or "—"
        rows.append(
            f"<tr>"
            f'<td><span class="pill blue">{html_lib.escape(cat_lbl)}</span></td>'
            f"<td><strong>{html_lib.escape(o.full_name)}</strong><br><small style='color:#5f5f5d'>{html_lib.escape(o.course_faculty or '')}</small></td>"
            f"<td>{html_lib.escape(o.position_title)}</td>"
            f"<td>{html_lib.escape(contacts)}</td>"
            f"<td>{html_lib.escape(o.notes or '—')}</td>"
            f'<td class="no-print"><div class="actions-cell"><button type="button" class="btn danger" onclick="deleteRecord(\'directory\', {o.id}, \'{html_lib.escape(o.full_name)}\')">🗑️ Видалити</button></div></td>'
            f"</tr>"
        )
    add_form = """
    <div id="add-panel" class="add-panel no-print">
      <form onsubmit="submitAddForm(event, 'directory')">
        <div class="add-grid">
          <div class="add-field"><label>Категорія *</label>
            <select name="category">
              <option value="department">Голова відділу СНТ</option>
              <option value="curator">Куратор Спілки</option>
              <option value="leadership">Рада СНТ (Керівництво)</option>
              <option value="other">Інша посадова особа</option>
            </select>
          </div>
          <div class="add-field"><label>ПІБ *</label><input name="full_name" required placeholder="Коваленко Олена"></div>
          <div class="add-field"><label>Посада / Відділ *</label><input name="position_title" required placeholder="Керівник медіавідділу"></div>
          <div class="add-field"><label>Курс і факультет</label><input name="course_faculty" placeholder="4 курс, Мед. №1"></div>
          <div class="add-field"><label>Telegram</label><input name="telegram_handle" placeholder="@username"></div>
          <div class="add-field"><label>Телефон</label><input name="phone" placeholder="+380..."></div>
          <div class="add-field"><label>Email</label><input name="email" placeholder="name@nmu.ua"></div>
          <div class="add-field"><label>Примітка</label><input name="notes" placeholder="Додаткова інформація"></div>
        </div>
        <button type="submit" class="btn primary">Додати особу</button>
      </form>
    </div>"""
    return _render_readable_table_html(
        "Контакти керівництва, голів відділів та кураторів СНТ",
        "Усі посадові особи СНТ ім. О.А. Киселя (редагування доступне в Адмін-панелі)",
        ["Категорія", "ПІБ та курс", "Посада / Відділ", "Контакти (TG / Тел / Email)", "Примітка", "Дії"],
        "".join(rows),
        len(items),
        add_form_html=add_form,
        token=token,
    )


@app.post("/api/views/directory")
async def view_add_official(request: Request, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("admin",))
    data = await request.json()
    rec = DirectoryOfficial(
        category=data.get("category") or "other",
        position_title=(data.get("position_title") or "").strip(),
        full_name=(data.get("full_name") or "").strip(),
        course_faculty=(data.get("course_faculty") or "").strip() or None,
        telegram_handle=(data.get("telegram_handle") or "").strip() or None,
        phone=(data.get("phone") or "").strip() or None,
        email=(data.get("email") or "").strip() or None,
        notes=(data.get("notes") or "").strip() or None,
    )
    db.add(rec)
    db.commit()
    return {"id": rec.id}


@app.delete("/api/views/directory/{official_id}")
def view_delete_official(official_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("admin",))
    rec = db.query(DirectoryOfficial).filter(DirectoryOfficial.id == official_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Запис не знайдено")
    db.delete(rec)
    db.commit()
    return {"deleted": official_id}


@app.get("/api/views/circles", response_class=HTMLResponse)
def view_circles_table(token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("admin",))
    items = db.query(CircleDirectory).order_by(CircleDirectory.union_name.asc(), CircleDirectory.id.asc()).all()
    rows = []
    for c in items:
        contacts = " • ".join(x for x in [c.elder_telegram, c.elder_phone, c.elder_email] if x) or "—"
        rows.append(
            f"<tr>"
            f'<td><span class="pill blue">{html_lib.escape(c.union_name)}</span></td>'
            f"<td><strong>{html_lib.escape(c.name)}</strong><br><small style='color:#5f5f5d'>{html_lib.escape(c.clinical_base or '')}</small></td>"
            f"<td><strong>{html_lib.escape(c.elder_name)}</strong><br><small style='color:#5f5f5d'>{html_lib.escape(c.elder_course or '')}</small></td>"
            f"<td>{html_lib.escape(contacts)}</td>"
            f"<td>{html_lib.escape(c.supervisor or '—')}</td>"
            f'<td class="no-print"><div class="actions-cell"><button type="button" class="btn danger" onclick="deleteRecord(\'circles\', {c.id}, \'{html_lib.escape(c.name)}\')">🗑️ Видалити</button></div></td>'
            f"</tr>"
        )
    add_form = """
    <div id="add-panel" class="add-panel no-print">
      <form onsubmit="submitAddForm(event, 'circles')">
        <div class="add-grid">
          <div class="add-field"><label>Спілка *</label>
            <select name="union_key">
              <option value="surgical">Хірургічна спілка</option>
              <option value="internal">Спілка внутрішньої медицини</option>
              <option value="biomedical">Спілка фундаментальних дисциплін</option>
              <option value="diagnostic">Діагностично-лабораторна спілка</option>
              <option value="maternal">Педіатрично-акушерська спілка</option>
              <option value="mental_public">Психічне здоров’я & Public Health</option>
              <option value="dental">Стоматологічний кластер</option>
              <option value="pharmacy">Фармацевтичний кластер</option>
            </select>
          </div>
          <div class="add-field"><label>Назва кафедри / гуртка *</label><input name="name" required placeholder="Кафедра ..."></div>
          <div class="add-field"><label>ПІБ старости *</label><input name="elder_name" required placeholder="Мельник Андрій"></div>
          <div class="add-field"><label>Курс і факультет старости</label><input name="elder_course" placeholder="5 курс, Мед. №1"></div>
          <div class="add-field"><label>Telegram старости</label><input name="elder_telegram" placeholder="@username"></div>
          <div class="add-field"><label>Телефон старости</label><input name="elder_phone" placeholder="+380..."></div>
          <div class="add-field"><label>Науковий керівник</label><input name="supervisor" placeholder="доц. ..."></div>
          <div class="add-field"><label>Клінічна база</label><input name="clinical_base" placeholder="КМКЛ №..."></div>
        </div>
        <button type="submit" class="btn primary">Додати гурток у каталог</button>
      </form>
    </div>"""
    return _render_readable_table_html(
        "Реєстр усіх наукових гуртків (СНГ) та старост кафедр",
        "Зміни в цій базі автоматично оновлюють каталог та форми вступу на всьому сайті",
        ["Спілка", "Кафедра / Гурток", "Староста та курс", "Контакти старости", "Науковий керівник", "Дії"],
        "".join(rows),
        len(items),
        add_form_html=add_form,
        token=token,
    )


@app.post("/api/views/circles")
async def view_add_circle(request: Request, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("admin",))
    data = await request.json()
    uk = data.get("union_key") or "surgical"
    rec = CircleDirectory(
        slug=f"{uk}-{secrets.token_hex(3)}",
        union_key=uk,
        union_name=UNION_NAMES_MAP.get(uk, "Спілка СНТ"),
        name=(data.get("name") or "").strip(),
        elder_name=(data.get("elder_name") or "").strip(),
        elder_course=(data.get("elder_course") or "").strip() or None,
        elder_telegram=(data.get("elder_telegram") or "@GurtkyNMU").strip(),
        elder_phone=(data.get("elder_phone") or "").strip() or None,
        supervisor=(data.get("supervisor") or "").strip() or None,
        clinical_base=(data.get("clinical_base") or "").strip() or None,
        schedule="Щомісяця за графіком кафедри",
    )
    db.add(rec)
    db.commit()
    return {"id": rec.id}


@app.delete("/api/views/circles/{circle_id}")
def view_delete_circle(circle_id: int, token: str = Query(...), db: Session = Depends(get_db)):
    verify_view_token(token, db, allowed_roles=("admin",))
    rec = db.query(CircleDirectory).filter(CircleDirectory.id == circle_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Гурток не знайдено")
    db.delete(rec)
    db.commit()
    return {"deleted": circle_id}


@app.patch("/api/admin/users/{user_id}")
def admin_update_user(
    user_id: int,
    req: AdminUserUpdate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Акаунт не знайдено")
    if req.full_name is not None:
        user.full_name = req.full_name.strip()
    if req.role is not None and req.role in ("student", "elder", "curator", "admin"):
        user.role = req.role
    if req.is_active is not None:
        if user.id == admin.id and not req.is_active:
            raise HTTPException(status_code=400, detail="Не можна деактивувати власний акаунт")
        user.is_active = req.is_active
    if req.password:
        if len(req.password) < 6:
            raise HTTPException(status_code=400, detail="Пароль має містити щонайменше 6 символів")
        user.password_hash = hash_password(req.password)
    if req.union_code is not None:
        user.union_code = req.union_code
    if req.department_code is not None:
        user.department_code = req.department_code
    if req.faculty_course is not None:
        user.faculty_course = req.faculty_course
    if req.notes is not None:
        user.notes = req.notes
    db.commit()
    db.refresh(user)
    return {"user": serialize_user(user)}


@app.delete("/api/admin/users/{user_id}")
def admin_delete_user(
    user_id: int,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Не можна видалити власний активний акаунт")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Акаунт не знайдено")
    db.delete(user)
    db.commit()
    return {"deleted": user_id}


@app.post("/api/admin/tokens")
def generate_token(
    req: TokenGenerateRequest,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    prefix = req.department_prefix.upper()[:6]
    suffix = secrets.token_hex(2).upper()
    code = f"{prefix}-NMU-{datetime.now(timezone.utc).year}-{suffix}"
    token = DepartmentToken(token_code=code, department_code=req.department_code)
    db.add(token)
    db.commit()
    return {"token_code": code, "department_code": req.department_code}


@app.get("/api/admin/export/excel")
def export_excel(
    month: Optional[str] = None,
    user: User = Depends(require_roles("curator", "admin")),
    db: Session = Depends(get_db),
):
    q = db.query(MonthlyReport)
    if month:
        q = q.filter(MonthlyReport.report_month == month)
    if user.role == "curator" and user.union_code:
        q = q.filter(MonthlyReport.union_name == user.union_code)
    rows = q.order_by(MonthlyReport.union_name, MonthlyReport.department_name).all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Звітність СНГ"
    ws.append([
        "Місяць",
        "Галузева Спілка",
        "Кафедра / СНГ",
        "Дата та локація",
        "Тема засідання",
        "Спікери та присутні",
        "Подав",
        "Світлофор",
        "Посилання",
    ])
    for r in rows:
        ws.append([
            r.report_month,
            r.union_name,
            r.department_name,
            r.meeting_date_location,
            r.topic,
            r.speakers_and_attendance,
            r.submitted_by or "",
            r.status.upper(),
            r.social_link or "",
        ])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="SNT_KYSIL_Summary.xlsx"'},
    )


@app.post("/api/certificates")
def issue_certificate(
    payload: CertificateCreate,
    admin: User = Depends(require_roles("curator", "admin")),
    db: Session = Depends(get_db),
):
    cert_code = f"SNT-{datetime.now(timezone.utc).year}-{secrets.token_hex(3).upper()}"
    cert = Certificate(
        cert_code=cert_code,
        holder_name=payload.holder_name,
        event_or_status=payload.event_or_status,
        credits_hours=payload.credits_hours,
    )
    db.add(cert)
    db.commit()
    verify_url = f"{settings.public_base_url.rstrip('/')}/api/verify/{cert_code}"
    return {
        "cert_code": cert_code,
        "verify_url": verify_url,
        "qr_url": f"{verify_url}/qr.png",
    }


@app.get("/api/certificates")
def list_certificates(
    user: User = Depends(require_roles("curator", "admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(Certificate).order_by(Certificate.issued_at.desc()).limit(50).all()
    return [
        {
            "cert_code": c.cert_code,
            "holder_name": c.holder_name,
            "event_or_status": c.event_or_status,
            "credits_hours": c.credits_hours,
            "issued_at": c.issued_at.isoformat() if c.issued_at else None,
        }
        for c in rows
    ]


@app.post("/api/telegram/webhook")
async def telegram_webhook(request: Request, db: Session = Depends(get_db)):
    if not settings.telegram_bot_token:
        return {"ok": False}
    update = await request.json()
    msg = update.get("message") or {}
    chat = msg.get("chat") or {}
    chat_id = chat.get("id")
    text_in = (msg.get("text") or "").strip()
    first_name = (msg.get("from") or {}).get("first_name", "Досліднику")

    if not chat_id or not text_in:
        return {"ok": True}

    reply = None
    portal_url = "https://brslvdrkchv.github.io/KYSIL"

    if text_in.startswith("/start"):
        reply = (
            f"Вітаємо, <b>{first_name}</b>! 👋\n\n"
            "Це офіційний бот <b>СНТ імені О.А. Киселя НМУ</b>.\n"
            f"Ваш Telegram ID: <code>{chat_id}</code>\n\n"
            "Доступні команди:\n"
            "• /cabinet — Персональний кабінет (за виданим доступом)\n"
            "• /join — Подати заявку на вступ (без реєстрації)\n"
            "• /deadline — Дедлайни звітності СНГ\n"
            "• /verify <code>SNT-2026-XXXXXX</code> — перевірити сертифікат"
        )
    elif text_in.startswith("/cabinet"):
        reply = f"🔐 Персональний кабінет (за індивідуальним логіном та паролем):\n{portal_url}/cabinet.html"
    elif text_in.startswith("/join"):
        reply = f"📝 Подати заявку до гуртка або Активу СНТ без реєстрації:\n{portal_url}/join.html"
    elif text_in.startswith("/deadline"):
        reply = (
            "📅 <b>Дедлайни звітності СНТ:</b>\n"
            "• Щомісячний звіт старости СНГ — <b>до 5 числа</b>.\n"
            "• План роботи гуртка на рік — <b>до 5 жовтня</b>.\n\n"
            f"Кабінет старости: {portal_url}/cabinet.html"
        )
    elif text_in.startswith("/verify"):
        parts = text_in.split(maxsplit=1)
        code = parts[1].strip().upper() if len(parts) > 1 else ""
        if not code:
            reply = "Вкажіть код сертифіката, наприклад: <code>/verify SNT-2026-A1B2C3</code>"
        else:
            cert = db.query(Certificate).filter(Certificate.cert_code == code).first()
            if cert:
                reply = (
                    f"✅ <b>Сертифікат ДІЙСНИЙ</b>\n"
                    f"Код: <code>{cert.cert_code}</code>\n"
                    f"Власник: <b>{cert.holder_name}</b>\n"
                    f"Подія/Статус: {cert.event_or_status}\n"
                    f"Кредити: {cert.credits_hours or '—'}"
                )
            else:
                reply = f"❌ Сертифікат <code>{code}</code> не знайдено у реєстрі СНТ."

    if reply:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                await client.post(
                    f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage",
                    json={"chat_id": chat_id, "text": reply, "parse_mode": "HTML"},
                )
        except Exception:
            pass
    return {"ok": True}
