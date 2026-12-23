from pydantic_settings import BaseSettings
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    APP_NAME: str = "FRUTOSH CAFÉ API"
    TAGLINE: str = "Freshness with Personal Touch"
    CURRENCY: str = "INR"
    CURRENCY_SYMBOL: str = "₹"
    SECRET_KEY: str = "frutosh-cafe-super-secret-jwt-key-change-in-production-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'frutosh_cafe.db').as_posix()}"
    UPLOAD_DIR: str = str(BASE_DIR / "uploads")
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
