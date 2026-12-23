import uuid
from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.models import (
    Coupon,
    Notification,
    Order,
    Payment,
    Product,
    ShopSetting,
)


def get_setting_val(db: Session, key: str, default=None):
    row = db.query(ShopSetting).filter(ShopSetting.key == key).first()
    if row and isinstance(row.value, dict) and "val" in row.value:
        return row.value["val"]
    return default


def validate_and_calc_coupon(db: Session, code: str, subtotal: float) -> tuple[float, Coupon]:
    coupon = db.query(Coupon).filter(Coupon.code == code.strip().upper()).first()
    if not coupon or not coupon.is_active:
        raise HTTPException(status_code=400, detail="Invalid or inactive coupon code")

    now = datetime.now(timezone.utc)
    if coupon.start_date:
        sd = coupon.start_date.replace(tzinfo=timezone.utc) if coupon.start_date.tzinfo is None else coupon.start_date
        if now < sd:
            raise HTTPException(status_code=400, detail="Coupon is not active yet")
    if coupon.expiry_date:
        ed = coupon.expiry_date.replace(tzinfo=timezone.utc) if coupon.expiry_date.tzinfo is None else coupon.expiry_date
        if now > ed:
            raise HTTPException(status_code=400, detail="Coupon has expired")

    if subtotal < coupon.min_order_amount:
        raise HTTPException(
            status_code=400,
            detail=f"Minimum order amount of ₹{coupon.min_order_amount:.0f} required for this coupon",
        )

    if coupon.discount_type == "percentage":
        discount = round((subtotal * coupon.discount_value) / 100.0, 2)
        if coupon.max_discount:
            discount = min(discount, coupon.max_discount)
    else:
        discount = min(coupon.discount_value, subtotal)

    return round(discount, 2), coupon


def generate_order_id(db: Session) -> str:
    count = db.query(Order).count()
    candidate = f"FRU{10001 + count}"
    while db.query(Order).filter(Order.order_id == candidate).first():
        count += 1
        candidate = f"FRU{10001 + count}"
    return candidate


def create_order_from_payload(db: Session, payload, customer_id: str | None = None) -> Order:
    if payload.order_type == "delivery":
        if not get_setting_val(db, "delivery_enabled", True):
            raise HTTPException(status_code=400, detail="Delivery is currently disabled by the shop")
        if not payload.delivery_address.strip():
            raise HTTPException(status_code=400, detail="Delivery address is required")
        if payload.payment_method == "Cash on Delivery" and not get_setting_val(db, "cod_enabled", True):
            raise HTTPException(status_code=400, detail="Cash on Delivery is currently disabled")

    if payload.order_type == "dine_in" and not payload.table_number.strip():
        raise HTTPException(status_code=400, detail="Table number is required for dine-in orders")

    order_items = []
    subtotal = 0.0

    for item_in in payload.items:
        product = db.query(Product).filter(Product.id == item_in.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_in.product_id} not found")
        if not product.is_active or not product.is_available or product.price <= 0:
            raise HTTPException(
                status_code=400,
                detail=f"'{product.name}' is currently sold out or unavailable for ordering",
            )
        line_total = round(product.price * item_in.quantity, 2)
        subtotal += line_total
        order_items.append(
            {
                "product_id": product.id,
                "product_name": product.name,
                "quantity": item_in.quantity,
                "price": product.price,
                "total": line_total,
                "special_instructions": item_in.special_instructions,
            }
        )

    subtotal = round(subtotal, 2)
    discount = 0.0
    coupon_code = None
    if payload.coupon_code and payload.coupon_code.strip():
        discount, coupon = validate_and_calc_coupon(db, payload.coupon_code, subtotal)
        coupon_code = coupon.code

    tax_rate = float(get_setting_val(db, "tax_rate", 5.0) or 0.0)
    taxable = max(0.0, subtotal - discount)
    tax_amount = round((taxable * tax_rate) / 100.0, 2)

    delivery_charge = 0.0
    if payload.order_type == "delivery":
        free_above = float(get_setting_val(db, "free_delivery_above", 300.0) or 300.0)
        base_delivery = float(get_setting_val(db, "delivery_charge", 30.0) or 0.0)
        delivery_charge = 0.0 if subtotal >= free_above else base_delivery

    total_amount = round(taxable + tax_amount + delivery_charge, 2)
    order_id = generate_order_id(db)

    order = Order(
        id=order_id,
        order_id=order_id,
        customer_id=customer_id,
        customer_name=payload.customer_name.strip(),
        customer_phone=payload.customer_phone.strip(),
        items=order_items,
        subtotal=subtotal,
        tax_amount=tax_amount,
        delivery_charge=delivery_charge,
        discount=discount,
        coupon_code=coupon_code,
        total_amount=total_amount,
        order_type=payload.order_type,
        delivery_address=payload.delivery_address.strip(),
        table_number=payload.table_number.strip(),
        special_instructions=payload.special_instructions.strip(),
        payment_method=payload.payment_method,
        payment_status="pending",
        order_status="placed",
    )
    db.add(order)

    payment = Payment(
        id=f"PAY-{uuid.uuid4().hex[:10].upper()}",
        order_id=order_id,
        customer_id=customer_id,
        amount=total_amount,
        method=payload.payment_method,
        status="pending",
    )
    db.add(payment)

    admin_notif = Notification(
        id=f"NTF-{uuid.uuid4().hex[:10].upper()}",
        recipient_id="admin",
        title=f"New Order {order_id}",
        message=f"{order.customer_name} placed a {order.order_type} order worth ₹{total_amount:.0f}",
        order_id=order_id,
    )
    db.add(admin_notif)

    if customer_id:
        cust_notif = Notification(
            id=f"NTF-{uuid.uuid4().hex[:10].upper()}",
            recipient_id=customer_id,
            title=f"Order {order_id} Placed",
            message=f"Your order of ₹{total_amount:.0f} has been sent to FRUTOSH CAFÉ.",
            order_id=order_id,
        )
        db.add(cust_notif)

    db.commit()
    db.refresh(order)
    return order
