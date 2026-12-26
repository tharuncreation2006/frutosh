from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.database.db import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=True)
    password_hash = Column(String(255), nullable=False)
    addresses = Column(JSON, default=list)  # list of {id, label, address, landmark}
    favorites = Column(JSON, default=list)  # list of product_ids
    is_blocked = Column(Boolean, default=False)
    otp_code = Column(String(10), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    orders = relationship("Order", back_populates="customer")


class Admin(Base):
    __tablename__ = "admins"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    phone = Column(String(20), nullable=True)
    role = Column(String(30), default="owner")  # owner, manager, staff
    password_hash = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class AdminSession(Base):
    __tablename__ = "admin_sessions"

    id = Column(String, primary_key=True, index=True)
    admin_id = Column(String, ForeignKey("admins.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    expires_at = Column(DateTime(timezone=True), nullable=False)


class Category(Base):
    __tablename__ = "categories"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(100), unique=True, index=True, nullable=False)
    description = Column(Text, default="")
    image_url = Column(String(500), default="")
    display_order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)

    products = relationship("Product", back_populates="category")


class Product(Base):
    __tablename__ = "products"

    id = Column(String, primary_key=True, index=True)
    category_id = Column(String, ForeignKey("categories.id"), nullable=False)
    name = Column(String(160), nullable=False, index=True)
    description = Column(Text, default="")
    price = Column(Float, nullable=False, default=0.0)
    image_url = Column(String(500), default="")
    is_veg = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    is_available = Column(Boolean, default=True)
    is_popular = Column(Boolean, default=False)
    is_recommended = Column(Boolean, default=False)
    is_best_seller = Column(Boolean, default=False)
    price_pending = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    category = relationship("Category", back_populates="products")


class Cart(Base):
    __tablename__ = "carts"

    id = Column(String, primary_key=True, index=True)
    customer_id = Column(String, ForeignKey("users.id"), unique=True, nullable=False)
    items = Column(JSON, default=list)  # [{product_id, quantity, special_instructions}]
    coupon_code = Column(String(50), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class Order(Base):
    __tablename__ = "orders"

    id = Column(String, primary_key=True, index=True)  # e.g., FRU10001
    order_id = Column(String, unique=True, index=True, nullable=False)
    customer_id = Column(String, ForeignKey("users.id"), nullable=True)
    customer_name = Column(String(120), nullable=False)
    customer_phone = Column(String(20), nullable=False)
    items = Column(JSON, nullable=False)  # [{product_id, product_name, quantity, price, total, special_instructions}]
    subtotal = Column(Float, nullable=False)
    tax_amount = Column(Float, default=0.0)
    delivery_charge = Column(Float, default=0.0)
    discount = Column(Float, default=0.0)
    coupon_code = Column(String(50), nullable=True)
    total_amount = Column(Float, nullable=False)
    order_type = Column(String(20), default="pickup")  # pickup, delivery, dine_in
    delivery_address = Column(Text, default="")
    table_number = Column(String(20), default="")
    special_instructions = Column(Text, default="")
    payment_method = Column(String(40), default="UPI")  # UPI, Google Pay, PhonePe, Paytm, Razorpay, Cash on Pickup, Cash on Delivery
    payment_status = Column(String(30), default="pending")  # pending, paid, failed, refunded
    order_status = Column(String(30), default="placed")  # placed, accepted, preparing, ready, out_for_delivery, completed, rejected, cancelled
    rejection_reason = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    customer = relationship("User", back_populates="orders")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(String, primary_key=True, index=True)
    order_id = Column(String, ForeignKey("orders.order_id"), nullable=False, index=True)
    customer_id = Column(String, nullable=True)
    amount = Column(Float, nullable=False)
    method = Column(String(40), nullable=False)
    status = Column(String(30), default="pending")  # pending, paid, failed, refunded
    transaction_ref = Column(String(120), default="")
    razorpay_order_id = Column(String(120), default="")
    razorpay_payment_id = Column(String(120), default="")
    verified_by = Column(String(120), default="")
    notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Coupon(Base):
    __tablename__ = "coupons"

    id = Column(String, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)
    description = Column(Text, default="")
    discount_type = Column(String(20), default="percentage")  # percentage, fixed
    discount_value = Column(Float, nullable=False)
    min_order_amount = Column(Float, default=0.0)
    max_discount = Column(Float, nullable=True)
    start_date = Column(DateTime(timezone=True), nullable=True)
    expiry_date = Column(DateTime(timezone=True), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Review(Base):
    __tablename__ = "reviews"

    id = Column(String, primary_key=True, index=True)
    product_id = Column(String, ForeignKey("products.id"), nullable=False, index=True)
    customer_id = Column(String, ForeignKey("users.id"), nullable=False)
    customer_name = Column(String(120), nullable=False)
    rating = Column(Integer, nullable=False)  # 1..5
    comment = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, index=True)
    recipient_id = Column(String, index=True, nullable=False)  # customer_id or "admin"
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    order_id = Column(String, nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class ShopSetting(Base):
    __tablename__ = "settings"

    key = Column(String(80), primary_key=True)
    value = Column(JSON, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id = Column(String, primary_key=True, index=True)
    name = Column(String(160), nullable=False, index=True)
    category = Column(String(80), default="General")
    count = Column(Float, nullable=False, default=0.0)
    unit = Column(String(30), default="pcs")
    price = Column(Float, nullable=False, default=0.0)
    stock_date = Column(String(20), nullable=False)
    expiry_date = Column(String(20), nullable=True)
    notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
