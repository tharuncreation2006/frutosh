import random
import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.core.security import (
    create_access_token,
    get_current_admin,
    get_current_user,
    hash_password,
    verify_password,
)
from app.database.db import get_db
from app.models.models import Admin, User
from app.schemas.schemas import (
    AddressItem,
    AdminLogin,
    AdminPasswordChange,
    CustomerLogin,
    CustomerRegister,
    ForgotPasswordRequest,
    OTPRequest,
    OTPVerify,
    ProfileUpdate,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def serialize_user(u: User) -> dict:
    return {
        "id": u.id,
        "name": u.name,
        "phone": u.phone,
        "email": u.email,
        "addresses": u.addresses or [],
        "favorites": u.favorites or [],
        "is_blocked": u.is_blocked,
    }


@router.post("/register")
def register_customer(payload: CustomerRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.phone == payload.phone.strip()).first():
        raise HTTPException(status_code=400, detail="Phone number already registered")
    if payload.email and db.query(User).filter(User.email == payload.email.strip().lower()).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    uid = f"USER{db.query(User).count() + 1:03d}"
    while db.query(User).filter(User.id == uid).first():
        uid = f"USER{uuid.uuid4().hex[:6].upper()}"

    user = User(
        id=uid,
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        email=payload.email.strip().lower() if payload.email else None,
        password_hash=hash_password(payload.password),
        addresses=[],
        favorites=[],
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": user.id, "role": "customer"})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/login")
def login_customer(payload: CustomerLogin, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = db.query(User).filter((User.phone == ident) | (User.email == ident.lower())).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid phone/email or password")
    if user.is_blocked:
        raise HTTPException(status_code=403, detail="Your account has been blocked by the shop")
    token = create_access_token({"sub": user.id, "role": "customer"})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/otp/request")
def request_otp(payload: OTPRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == payload.phone.strip()).first()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this phone number")
    otp = str(random.randint(100000, 999999))
    user.otp_code = otp
    db.commit()
    # Demo response returns OTP for local testing; in production send via SMS gateway
    return {"message": "OTP sent to registered mobile number", "demo_otp": otp}


@router.post("/otp/verify")
def verify_otp(payload: OTPVerify, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == payload.phone.strip()).first()
    if not user or not user.otp_code or user.otp_code != payload.otp.strip():
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
    if user.is_blocked:
        raise HTTPException(status_code=403, detail="Your account has been blocked by the shop")
    user.otp_code = None
    db.commit()
    token = create_access_token({"sub": user.id, "role": "customer"})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    ident = payload.identifier.strip()
    user = db.query(User).filter((User.phone == ident) | (User.email == ident.lower())).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found")
    if not user.otp_code or user.otp_code != payload.otp.strip():
        raise HTTPException(status_code=400, detail="Invalid OTP for password reset")
    user.password_hash = hash_password(payload.new_password)
    user.otp_code = None
    db.commit()
    return {"message": "Password reset successfully"}


@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return serialize_user(user)


@router.put("/me")
def update_me(payload: ProfileUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.name:
        user.name = payload.name.strip()
    if payload.email is not None:
        user.email = payload.email.strip().lower() or None
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.post("/me/addresses")
def add_address(payload: AddressItem, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addrs = list(user.addresses or [])
    new_addr = {
        "id": payload.id or f"addr-{uuid.uuid4().hex[:6]}",
        "label": payload.label,
        "address": payload.address,
        "landmark": payload.landmark or "",
    }
    addrs.append(new_addr)
    user.addresses = addrs
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.delete("/me/addresses/{addr_id}")
def delete_address(addr_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.addresses = [a for a in (user.addresses or []) if a.get("id") != addr_id]
    db.commit()
    db.refresh(user)
    return serialize_user(user)


@router.post("/me/favorites/{product_id}")
def toggle_favorite(product_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    favs = list(user.favorites or [])
    if product_id in favs:
        favs.remove(product_id)
    else:
        favs.append(product_id)
    user.favorites = favs
    db.commit()
    db.refresh(user)
    return serialize_user(user)


# --- Admin Auth ---
@router.post("/admin/login")
def admin_login(payload: AdminLogin, db: Session = Depends(get_db)):
    ident = (payload.user_id or payload.email or "").strip()
    if not ident:
        raise HTTPException(status_code=400, detail="User ID is required")
    admin = (
        db.query(Admin)
        .filter(
            (func.lower(Admin.email) == ident.lower())
            | (func.lower(Admin.name) == ident.lower())
            | (func.lower(Admin.id) == ident.lower())
        )
        .first()
    )
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid user ID or password")
    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Admin account is inactive")
    token = create_access_token({"sub": admin.id, "role": admin.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "admin": {
            "id": admin.id,
            "name": admin.name,
            "email": admin.email,
            "phone": admin.phone,
            "role": admin.role,
        },
    }


@router.get("/admin/me")
def get_admin_me(admin: Admin = Depends(get_current_admin)):
    return {
        "id": admin.id,
        "name": admin.name,
        "email": admin.email,
        "phone": admin.phone,
        "role": admin.role,
    }


@router.post("/admin/change-password")
def change_admin_password(
    payload: AdminPasswordChange,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    admin.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Admin password updated successfully"}
