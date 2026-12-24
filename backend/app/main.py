from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.database.db import Base, SessionLocal, engine
from app.database.seed import seed_database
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


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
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
