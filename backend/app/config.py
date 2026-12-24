from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "SNT KYSIL API"
    public_base_url: str = "https://kysil.yourdomain.org"
    jwt_secret: str = "change-me-to-long-random-secret"
    jwt_ttl_hours: int = 24 * 14

    database_url: str = "postgresql+psycopg://kysil:kysil_pass@db:5432/kysil"

    # Telegram Bot
    telegram_bot_token: str = ""
    telegram_admin_chat_id: str = ""

    # External Cloud Object Storage (Google Cloud Storage HMAC or Cloudflare R2)
    s3_endpoint_url: str = "https://storage.googleapis.com"
    s3_region: str = "auto"
    s3_bucket_name: str = ""
    s3_access_key_id: str = ""
    s3_secret_access_key: str = ""
    s3_public_base_url: str = ""


settings = Settings()
