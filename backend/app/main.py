from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import io
import os
import secrets
from typing import Optional

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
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
    DepartmentToken,
    MonthlyReport,
    SessionLocal,
    StoredFile,
    User,
    get_db,
    init_db,
)
from .storage import is_storage_configured, upload_bytes_to_cloud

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
            "exp": exp,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )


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


@app.on_event("startup")
async def on_startup() -> None:
    init_db()
    seed_initial_accounts()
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
    return {"user": serialize_user(user)}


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
