import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.security import get_current_admin, get_current_user, get_optional_user
from app.core.websocket import ws_manager
from app.database.db import get_db
from app.models.models import Cart, Notification, Order, Payment, User
from app.schemas.schemas import OrderCreate, OrderStatusUpdate
from app.services.order_service import create_order_from_payload

router = APIRouter(prefix="/api/orders", tags=["Orders"])


def serialize_order(o: Order) -> dict:
    return {
        "id": o.id,
        "order_id": o.order_id,
        "customer_id": o.customer_id,
        "customer_name": o.customer_name,
        "customer_phone": o.customer_phone,
        "items": o.items,
        "subtotal": o.subtotal,
        "tax_amount": o.tax_amount,
        "delivery_charge": o.delivery_charge,
        "discount": o.discount,
        "coupon_code": o.coupon_code,
        "total_amount": o.total_amount,
        "order_type": o.order_type,
        "delivery_address": o.delivery_address,
        "table_number": o.table_number,
        "special_instructions": o.special_instructions,
        "payment_method": o.payment_method,
        "payment_status": o.payment_status,
        "order_status": o.order_status,
        "rejection_reason": o.rejection_reason,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "updated_at": o.updated_at.isoformat() if o.updated_at else None,
    }


@router.post("")
async def place_order(
    payload: OrderCreate,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    order = create_order_from_payload(db, payload, customer_id=user.id if user else None)
    if user:
        cart = db.query(Cart).filter(Cart.customer_id == user.id).first()
        if cart:
            cart.items = []
            cart.coupon_code = None
            db.commit()

    data = serialize_order(order)
    await ws_manager.broadcast_admin({"type": "new_order", "order": data})
    return data


@router.get("/my")
def get_my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    orders = (
        db.query(Order)
        .filter(Order.customer_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.get("/{order_id}")
def get_order_by_id(order_id: str, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return serialize_order(order)


@router.post("/{order_id}/cancel")
async def cancel_customer_order(
    order_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.order_id == order_id, Order.customer_id == user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.order_status != "placed":
        raise HTTPException(
            status_code=400,
            detail="Orders can only be cancelled before the shop accepts or starts preparing.",
        )
    order.order_status = "cancelled"
    notif = Notification(
        id=f"NTF-{uuid.uuid4().hex[:10].upper()}",
        recipient_id="admin",
        title=f"Order {order.order_id} Cancelled",
        message=f"Customer {order.customer_name} cancelled order {order.order_id}.",
        order_id=order.order_id,
    )
    db.add(notif)
    db.commit()
    db.refresh(order)

    data = serialize_order(order)
    await ws_manager.broadcast_admin({"type": "order_updated", "order": data})
    return data


# --- Admin Order Management ---
@router.get("/admin/all")
def admin_list_orders(status: str | None = None, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    q = db.query(Order)
    if status and status != "all":
        q = q.filter(Order.order_status == status)
    orders = q.order_by(Order.created_at.desc()).all()
    return [serialize_order(o) for o in orders]


@router.put("/admin/{order_id}/status")
async def admin_update_order_status(
    order_id: str,
    payload: OrderStatusUpdate,
    admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    allowed = {
        "accepted",
        "preparing",
        "ready",
        "out_for_delivery",
        "completed",
        "rejected",
        "cancelled",
    }
    if payload.order_status not in allowed:
        raise HTTPException(status_code=400, detail="Invalid order status")

    order = db.query(Order).filter(Order.order_id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.order_status = payload.order_status
    if payload.order_status == "rejected":
        order.rejection_reason = payload.rejection_reason or "Rejected by shop"

    status_labels = {
        "accepted": "Order Accepted",
        "preparing": "Preparing Your Food",
        "ready": "Ready for Pickup",
        "out_for_delivery": "Out for Delivery",
        "completed": "Order Completed",
        "rejected": "Order Rejected",
        "cancelled": "Order Cancelled",
    }
    title = f"{order.order_id}: {status_labels.get(payload.order_status, payload.order_status)}"
    msg = (
        f"Reason: {order.rejection_reason}"
        if payload.order_status == "rejected"
        else f"Your order {order.order_id} is now {status_labels.get(payload.order_status)}."
    )

    if order.customer_id:
        notif = Notification(
            id=f"NTF-{uuid.uuid4().hex[:10].upper()}",
            recipient_id=order.customer_id,
            title=title,
            message=msg,
            order_id=order.order_id,
        )
        db.add(notif)

    db.commit()
    db.refresh(order)
    data = serialize_order(order)

    await ws_manager.broadcast_admin({"type": "order_updated", "order": data})
    if order.customer_id:
        await ws_manager.send_to_customer(
            order.customer_id,
            {"type": "order_status", "order": data, "title": title, "message": msg},
        )
    return data
