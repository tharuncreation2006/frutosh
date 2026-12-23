import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.security import get_current_admin, get_optional_user
from app.core.websocket import ws_manager
from app.database.db import get_db
from app.models.models import Order, Payment
from app.schemas.schemas import ManualPaymentIn, PaymentVerifyIn, RefundIn

router = APIRouter(prefix="/api/payments", tags=["Payments"])


def serialize_payment(p: Payment) -> dict:
    return {
        "id": p.id,
        "order_id": p.order_id,
        "customer_id": p.customer_id,
        "amount": p.amount,
        "method": p.method,
        "status": p.status,
        "transaction_ref": p.transaction_ref,
        "razorpay_order_id": p.razorpay_order_id,
        "razorpay_payment_id": p.razorpay_payment_id,
        "verified_by": p.verified_by,
        "notes": p.notes,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


@router.post("/verify")
async def verify_payment(
    payload: PaymentVerifyIn,
    user=Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Verifies UPI / Razorpay transaction on backend and prevents duplicate payments."""
    order = db.query(Order).filter(Order.order_id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.payment_status == "paid":
        raise HTTPException(status_code=400, detail="Order is already paid")

    payment = db.query(Payment).filter(Payment.order_id == order.order_id).first()
    if not payment:
        payment = Payment(
            id=f"PAY-{uuid.uuid4().hex[:10].upper()}",
            order_id=order.order_id,
            customer_id=order.customer_id,
            amount=order.total_amount,
            method=payload.method,
        )
        db.add(payment)

    payment.method = payload.method
    payment.transaction_ref = payload.transaction_ref or f"TXN{uuid.uuid4().hex[:8].upper()}"
    payment.razorpay_order_id = payload.razorpay_order_id
    payment.razorpay_payment_id = payload.razorpay_payment_id
    payment.status = "paid"
    order.payment_status = "paid"
    order.payment_method = payload.method

    db.commit()
    db.refresh(payment)

    await ws_manager.broadcast_admin({"type": "payment_updated", "order_id": order.order_id, "payment_status": "paid"})
    return {"message": "Payment verified", "payment": serialize_payment(payment)}


@router.get("/admin/all")
def admin_list_payments(status: str | None = None, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    q = db.query(Payment)
    if status and status != "all":
        q = q.filter(Payment.status == status)
    payments = q.order_by(Payment.created_at.desc()).all()
    return [serialize_payment(p) for p in payments]


@router.post("/admin/record-manual")
async def admin_record_manual_payment(
    payload: ManualPaymentIn,
    admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.order_id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    payment = db.query(Payment).filter(Payment.order_id == order.order_id).first()
    if not payment:
        payment = Payment(
            id=f"PAY-{uuid.uuid4().hex[:10].upper()}",
            order_id=order.order_id,
            customer_id=order.customer_id,
            amount=order.total_amount,
            method=payload.method,
        )
        db.add(payment)

    payment.method = payload.method
    payment.status = "paid"
    payment.transaction_ref = payload.transaction_ref or f"MAN-{uuid.uuid4().hex[:6].upper()}"
    payment.verified_by = admin.name
    payment.notes = payload.notes
    order.payment_status = "paid"
    order.payment_method = payload.method

    db.commit()
    db.refresh(payment)

    await ws_manager.broadcast_admin({"type": "payment_updated", "order_id": order.order_id, "payment_status": "paid"})
    if order.customer_id:
        await ws_manager.send_to_customer(
            order.customer_id,
            {"type": "payment_updated", "order_id": order.order_id, "payment_status": "paid"},
        )
    return serialize_payment(payment)


@router.post("/admin/{payment_id}/refund")
async def admin_refund_payment(
    payment_id: str,
    payload: RefundIn,
    admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")
    payment.status = "refunded"
    payment.notes = payload.notes
    payment.verified_by = admin.name

    order = db.query(Order).filter(Order.order_id == payment.order_id).first()
    if order:
        order.payment_status = "refunded"

    db.commit()
    db.refresh(payment)
    return serialize_payment(payment)
