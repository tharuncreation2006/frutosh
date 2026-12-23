import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.security import get_current_admin
from app.database.db import get_db
from app.models.models import Coupon
from app.schemas.schemas import CouponCreate, CouponUpdate, CouponValidateIn
from app.services.order_service import validate_and_calc_coupon

router = APIRouter(prefix="/api/coupons", tags=["Coupons"])


def serialize_coupon(c: Coupon) -> dict:
    return {
        "id": c.id,
        "code": c.code,
        "description": c.description,
        "discount_type": c.discount_type,
        "discount_value": c.discount_value,
        "min_order_amount": c.min_order_amount,
        "max_discount": c.max_discount,
        "start_date": c.start_date.isoformat() if c.start_date else None,
        "expiry_date": c.expiry_date.isoformat() if c.expiry_date else None,
        "is_active": c.is_active,
    }


@router.get("/active")
def list_active_coupons(db: Session = Depends(get_db)):
    coupons = db.query(Coupon).filter(Coupon.is_active == True).all()
    return [serialize_coupon(c) for c in coupons]


@router.post("/validate")
def validate_coupon(payload: CouponValidateIn, db: Session = Depends(get_db)):
    discount, coupon = validate_and_calc_coupon(db, payload.code, payload.subtotal)
    return {"valid": True, "discount": discount, "coupon": serialize_coupon(coupon)}


@router.get("/admin/all")
def admin_list_coupons(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    return [serialize_coupon(c) for c in db.query(Coupon).order_by(Coupon.created_at.desc()).all()]


@router.post("/admin")
def admin_create_coupon(payload: CouponCreate, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    code = payload.code.strip().upper()
    if db.query(Coupon).filter(Coupon.code == code).first():
        raise HTTPException(status_code=400, detail="Coupon code already exists")
    c = Coupon(
        id=f"CPN-{uuid.uuid4().hex[:6].upper()}",
        code=code,
        description=payload.description,
        discount_type=payload.discount_type,
        discount_value=payload.discount_value,
        min_order_amount=payload.min_order_amount,
        max_discount=payload.max_discount,
        start_date=payload.start_date,
        expiry_date=payload.expiry_date,
        is_active=payload.is_active,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return serialize_coupon(c)


@router.put("/admin/{coupon_id}")
def admin_update_coupon(coupon_id: str, payload: CouponUpdate, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    c = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Coupon not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return serialize_coupon(c)


@router.delete("/admin/{coupon_id}")
def admin_delete_coupon(coupon_id: str, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    c = db.query(Coupon).filter(Coupon.id == coupon_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Coupon not found")
    db.delete(c)
    db.commit()
    return {"message": "Coupon deleted"}
