"""External Cloud Object Storage client (Google Cloud Storage HMAC or Cloudflare R2).
Files are streamed straight to the bucket — zero local VM disk bloat.
"""

from datetime import datetime, timezone
import re
import uuid
import boto3
from botocore.config import Config

from .config import settings


def is_storage_configured() -> bool:
    return bool(
        settings.s3_bucket_name
        and settings.s3_access_key_id
        and settings.s3_secret_access_key
    )


def _get_s3_client():
    return boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint_url or None,
        region_name=settings.s3_region or "auto",
        aws_access_key_id=settings.s3_access_key_id,
        aws_secret_access_key=settings.s3_secret_access_key,
        config=Config(signature_version="s3v4"),
    )


def sanitize_filename(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", name.strip())
    return cleaned[:120] or "upload.bin"


def upload_bytes_to_cloud(
    data: bytes,
    original_filename: str,
    category: str = "general",
    content_type: str = "application/octet-stream",
) -> tuple[str, str]:
    """Uploads bytes directly to GCS or Cloudflare R2 and returns (object_key, url)."""
    if not is_storage_configured():
        raise RuntimeError(
            "External cloud storage (GCS / Cloudflare R2) is not configured in .env"
        )

    now = datetime.now(timezone.utc)
    safe_name = sanitize_filename(original_filename)
    object_key = f"{category}/{now:%Y/%m}/{uuid.uuid4().hex[:10]}_{safe_name}"

    client = _get_s3_client()
    client.put_object(
        Bucket=settings.s3_bucket_name,
        Key=object_key,
        Body=data,
        ContentType=content_type,
    )

    if settings.s3_public_base_url:
        url = f"{settings.s3_public_base_url.rstrip('/')}/{object_key}"
    else:
        url = client.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.s3_bucket_name, "Key": object_key},
            ExpiresIn=3600 * 24 * 7,
        )
    return object_key, url


def generate_download_url(object_key: str, expires_seconds: int = 3600) -> str:
    """Returns a fresh temporary download link for a stored file in cloud storage."""
    if not is_storage_configured():
        return ""
    if settings.s3_public_base_url:
        return f"{settings.s3_public_base_url.rstrip('/')}/{object_key}"
    client = _get_s3_client()
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.s3_bucket_name, "Key": object_key},
        ExpiresIn=expires_seconds,
    )


def download_bytes_from_cloud(object_key: str) -> bytes:
    """Downloads raw file bytes from cloud storage (used for custom certificate backgrounds)."""
    if not is_storage_configured():
        return b""
    client = _get_s3_client()
    resp = client.get_object(Bucket=settings.s3_bucket_name, Key=object_key)
    return resp["Body"].read()
