import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.security import get_current_user
from app.database.db import get_db
from app.models.models import Cart, Product, User
from app.schemas.schemas import CartSyncIn

router = APIRouter(prefix="/api/cart", tags=["Cart"])


@router.get("")
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = db.query(Cart).filter(Cart.customer_id == user.id).first()
    if not cart:
        return {"items": [], "coupon_code": None}
    return {"items": cart.items or [], "coupon_code": cart.coupon_code}


@router.put("")
def sync_cart(payload: CartSyncIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    valid_items = []
    for item in payload.items:
        if item.quantity <= 0:
            continue
        p = db.query(Product).filter(Product.id == item.product_id, Product.is_active == True).first()
        if p and p.price > 0:
            valid_items.append(
                {
                    "product_id": p.id,
                    "quantity": item.quantity,
                    "special_instructions": item.special_instructions,
                }
            )

    cart = db.query(Cart).filter(Cart.customer_id == user.id).first()
    if not cart:
        cart = Cart(
            id=f"CART-{uuid.uuid4().hex[:8]}",
            customer_id=user.id,
            items=valid_items,
            coupon_code=payload.coupon_code,
        )
        db.add(cart)
    else:
        cart.items = valid_items
        cart.coupon_code = payload.coupon_code
    db.commit()
    return {"items": cart.items, "coupon_code": cart.coupon_code}


@router.delete("")
def clear_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = db.query(Cart).filter(Cart.customer_id == user.id).first()
    if cart:
        cart.items = []
        cart.coupon_code = None
        db.commit()
    return {"message": "Cart cleared"}
