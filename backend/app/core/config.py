import os
from pydantic_settings import BaseSettings
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
IS_VERCEL = bool(os.getenv("VERCEL"))

_default_db = (
    "sqlite:////tmp/frutosh_cafe.db"
    if IS_VERCEL
    else f"sqlite:///{(BASE_DIR / 'frutosh_cafe.db').as_posix()}"
)
_default_upload_dir = "/tmp/uploads" if IS_VERCEL else str(BASE_DIR / "uploads")


class Settings(BaseSettings):
    APP_NAME: str = "FRUTOSH CAFÉ API"
    TAGLINE: str = "Freshness with Personal Touch"
    CURRENCY: str = "INR"
    CURRENCY_SYMBOL: str = "₹"
    SECRET_KEY: str = "frutosh-cafe-super-secret-jwt-key-change-in-production-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    DATABASE_URL: str = _default_db
    UPLOAD_DIR: str = _default_upload_dir
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""

    class Config:
        env_file = str(BASE_DIR / ".env")


settings = Settings()
if settings.DATABASE_URL.startswith("postgres://"):
    settings.DATABASE_URL = settings.DATABASE_URL.replace("postgres://", "postgresql://", 1)
Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
