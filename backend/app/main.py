from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import io
import secrets
from typing import Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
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
    StoredFile,
    User,
    get_db,
    init_db,
)
from .storage import is_storage_configured, upload_bytes_to_cloud

app = FastAPI(title=settings.app_name, version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup() -> None:
    init_db()
    # Auto-register Telegram Webhook when running on HTTPS (e.g. Render.com Free Web Service)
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


async def notify_telegram_admin(text: str) -> None:
    if not (settings.telegram_bot_token and settings.telegram_admin_chat_id):
        return
    url = f"https://api.telegram.org/bot{settings.telegram_bot_token}/sendMessage"
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            await client.post(
                url,
                json={
                    "chat_id": settings.telegram_admin_chat_id,
                    "text": text,
                    "parse_mode": "HTML",
                },
            )
    except Exception:
        pass


def verify_telegram_login_hash(payload: dict) -> bool:
    """Official Telegram Login Widget HMAC-SHA256 verification."""
    if not settings.telegram_bot_token:
        return False
    check_hash = payload.get("hash", "")
    data_pairs = [
        f"{k}={v}"
        for k, v in sorted(payload.items())
        if k != "hash" and v is not None
    ]
    data_check_string = "\n".join(data_pairs)
    secret_key = hashlib.sha256(settings.telegram_bot_token.encode()).digest()
    computed_hash = hmac.new(
        secret_key, data_check_string.encode(), hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(computed_hash, check_hash)


def issue_jwt(user: User) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=settings.jwt_ttl_hours)
    return jwt.encode(
        {
            "sub": str(user.id),
            "role": user.role,
            "name": user.full_name,
            "exp": exp,
        },
        settings.jwt_secret,
        algorithm="HS256",
    )


class TelegramAuthRequest(BaseModel):
    id: int
    first_name: str
    last_name: Optional[str] = None
    username: Optional[str] = None
    photo_url: Optional[str] = None
    auth_date: int
    hash: str


class TokenUpgradeRequest(BaseModel):
    user_id: int
    token_code: str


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


class MonthlyReportCreate(BaseModel):
    report_month: Optional[str] = None
    union_name: str = "Хірургічна спілка"
    department_name: str
    meeting_date_location: str
    topic: str
    speakers_and_attendance: str
    social_link: Optional[str] = None
    submitted_by: Optional[str] = None


class TokenGenerateRequest(BaseModel):
    department_prefix: str = "SURG"
    department_code: str = "SURG-HEPATO"


class CertificateCreate(BaseModel):
    holder_name: str
    event_or_status: str
    credits_hours: Optional[str] = "0.5 ECTS / 15 год."


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "cloud_storage_ready": is_storage_configured(),
        "telegram_bot_ready": bool(settings.telegram_bot_token),
    }


@app.post("/api/auth/telegram")
def auth_telegram(data: TelegramAuthRequest, db: Session = Depends(get_db)):
    if not verify_telegram_login_hash(data.model_dump()):
        raise HTTPException(status_code=401, detail="Invalid Telegram signature")

    full_name = f"{data.first_name} {data.last_name or ''}".strip()
    user = db.query(User).filter(User.telegram_id == str(data.id)).first()
    if not user:
        user = User(
            telegram_id=str(data.id),
            telegram_username=data.username,
            full_name=full_name,
            role="student",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return {
        "access_token": issue_jwt(user),
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "role": user.role,
            "department_code": user.department_code,
        },
    }


@app.post("/api/auth/token-upgrade")
def upgrade_to_elder(req: TokenUpgradeRequest, db: Session = Depends(get_db)):
    code = req.token_code.strip().upper()
    token = (
        db.query(DepartmentToken)
        .filter(DepartmentToken.token_code == code, DepartmentToken.is_used == False)
        .first()
    )
    if not token:
        raise HTTPException(status_code=404, detail="Токен не знайдено або вже використано")

    user = db.query(User).filter(User.id == req.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Користувача не знайдено")

    token.is_used = True
    token.used_by_user_id = user.id
    user.role = "elder"
    user.department_code = token.department_code
    db.commit()
    return {"status": "ok", "role": user.role, "department_code": user.department_code}


@app.post("/api/applications")
async def create_application(payload: ApplicationCreate, db: Session = Depends(get_db)):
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


@app.get("/api/applications")
def list_applications(kind: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Application)
    if kind:
        q = q.filter(Application.kind == kind)
    rows = q.order_by(Application.created_at.desc()).limit(100).all()
    return [
        {
            "id": r.id,
            "kind": r.kind,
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


@app.post("/api/reports")
async def submit_monthly_report(payload: MonthlyReportCreate, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    month = payload.report_month or f"{now:%Y-%m}"
    traffic_status = "green" if now.day <= 5 else "yellow"

    report = MonthlyReport(
        report_month=month,
        union_name=payload.union_name,
        department_name=payload.department_name,
        meeting_date_location=payload.meeting_date_location,
        topic=payload.topic,
        speakers_and_attendance=payload.speakers_and_attendance,
        social_link=payload.social_link,
        submitted_by=payload.submitted_by,
        status=traffic_status,
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    await notify_telegram_admin(
        f"🟢 <b>Звіт СНГ подано ({month})</b>\n"
        f"🏛 {payload.department_name}\n"
        f"📚 {payload.topic}\n"
        f"👥 {payload.speakers_and_attendance}"
    )
    return {"id": report.id, "status": report.status, "report_month": report.report_month}


@app.get("/api/reports")
def list_reports(month: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(MonthlyReport)
    if month:
        q = q.filter(MonthlyReport.report_month == month)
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
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@app.post("/api/admin/tokens")
def generate_token(req: TokenGenerateRequest, db: Session = Depends(get_db)):
    prefix = req.department_prefix.upper()[:6]
    suffix = secrets.token_hex(2).upper()
    code = f"{prefix}-NMU-{datetime.now(timezone.utc).year}-{suffix}"
    token = DepartmentToken(token_code=code, department_code=req.department_code)
    db.add(token)
    db.commit()
    return {"token_code": code, "department_code": req.department_code}


@app.get("/api/admin/export/excel")
def export_excel(month: Optional[str] = None, db: Session = Depends(get_db)):
    """Generates a ready-to-print .xlsx report for NMU Academic Council."""
    q = db.query(MonthlyReport)
    if month:
        q = q.filter(MonthlyReport.report_month == month)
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


@app.post("/api/files/upload")
async def upload_file(
    file: UploadFile = File(...),
    category: str = Form("annual_plan"),
    db: Session = Depends(get_db),
):
    """Uploads file directly to external GCS / Cloudflare R2 (zero local VM disk usage)."""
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
    )
    db.add(rec)
    db.commit()
    return {
        "id": rec.id,
        "filename": rec.original_filename,
        "object_key": rec.object_key,
        "url": rec.public_url,
    }


@app.post("/api/certificates")
def issue_certificate(payload: CertificateCreate, db: Session = Depends(get_db)):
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
    return {"cert_code": cert_code, "verify_url": verify_url}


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


@app.post("/api/telegram/webhook")
async def telegram_webhook(request: Request, db: Session = Depends(get_db)):
    """Handles Telegram Bot commands natively inside FastAPI (ideal for Render Free Tier!)."""
    if not settings.telegram_bot_token:
        return {"ok": False}
    update = await request.json()
    msg = update.get("message") or {}
    chat = msg.get("chat") or {}
    chat_id = chat.get("id")
    text = (msg.get("text") or "").strip()
    first_name = (msg.get("from") or {}).get("first_name", "Досліднику")

    if not chat_id or not text:
        return {"ok": True}

    reply = None
    portal_url = "https://brslvdrkchv.github.io/KYSIL"

    if text.startswith("/start"):
        reply = (
            f"Вітаємо, <b>{first_name}</b>! 👋\n\n"
            "Це офіційний бот <b>СНТ імені О.А. Киселя НМУ</b>.\n"
            f"Ваш Telegram ID: <code>{chat_id}</code>\n\n"
            "Доступні команди:\n"
            "• /cabinet — Особистий кабінет (4 рівні)\n"
            "• /deadline — Дедлайни звітності СНГ\n"
            "• /verify <code>SNT-2026-XXXXXX</code> — перевірити сертифікат"
        )
    elif text.startswith("/cabinet"):
        reply = f"🔐 Особистий кабінет СНТ ім. О.А. Киселя:\n{portal_url}/cabinet.html"
    elif text.startswith("/deadline"):
        reply = (
            "📅 <b>Дедлайни звітності СНТ:</b>\n"
            "• Щомісячний звіт старости СНГ — <b>до 5 числа</b>.\n"
            "• План роботи гуртка на рік — <b>до 5 жовтня</b>.\n\n"
            f"Подати звіт: {portal_url}/cabinet.html?role=elder"
        )
    elif text.startswith("/verify"):
        parts = text.split(maxsplit=1)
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
