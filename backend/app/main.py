from contextlib import asynccontextmanager
import logging
import time
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect
from sqlalchemy.exc import IntegrityError
from app.core.config import settings
from app.database.db import Base, SessionLocal, engine
from app.database.seed import seed_database
from app.models.models import Admin, Category, ShopSetting
from app.routes import (
    admin,
    auth,
    cart,
    coupons,
    inventory,
    menu,
    notifications,
    orders,
    payments,
    reviews,
    settings as settings_routes,
    ws,
)

logger = logging.getLogger("frutosh.startup")


def _init_database_once():
    inspector = inspect(engine)
    required_tables = ("admins", "admin_sessions", "inventory_items")
    if not all(inspector.has_table(t) for t in required_tables):
        Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        tax_row = db.query(ShopSetting).filter(ShopSetting.key == "tax_rate").first()
        needs_seed = (
            db.query(Admin).first() is None
            or db.query(Category).filter(Category.id == "cat-dips").first() is None
            or (tax_row is not None and isinstance(tax_row.value, dict) and tax_row.value.get("val") != 0.0)
        )
        if needs_seed:
            if tax_row is not None and isinstance(tax_row.value, dict) and tax_row.value.get("val") != 0.0:
                tax_row.value = {"val": 0.0}
                db.commit()
            seed_database(db)
    except IntegrityError:
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    last_err = None
    for attempt in range(3):
        try:
            _init_database_once()
            last_err = None
            break
        except Exception as exc:
            last_err = exc
            logger.warning("Startup DB init attempt %d failed: %s", attempt + 1, exc)
            if attempt < 2:
                time.sleep(1.0)
    if last_err is not None:
        logger.error("Database initialization failed after retries: %s", last_err)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="Centralized Backend API for FRUTOSH CAFÉ Customer & Shop Admin Applications",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth.router)
app.include_router(menu.router)
app.include_router(cart.router)
app.include_router(orders.router)
app.include_router(payments.router)
app.include_router(coupons.router)
app.include_router(reviews.router)
app.include_router(notifications.router)
app.include_router(admin.router)
app.include_router(inventory.router)
app.include_router(settings_routes.router)
app.include_router(ws.router)


@app.get("/")
def root():
    return {"status": "ok", "brand": "FRUTOSH CAFÉ", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health")
def health_check():
    return {"status": "ok", "brand": "FRUTOSH CAFÉ", "tagline": settings.TAGLINE}
