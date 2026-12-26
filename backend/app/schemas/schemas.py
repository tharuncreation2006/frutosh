from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, Field


# --- Auth & User ---
class CustomerRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=10, max_length=15)
    email: Optional[str] = None
    password: str = Field(..., min_length=6)


class CustomerLogin(BaseModel):
    identifier: str  # phone or email
    password: str


class OTPRequest(BaseModel):
    phone: str


class OTPVerify(BaseModel):
    phone: str
    otp: str


class ForgotPasswordRequest(BaseModel):
    identifier: str  # phone or email
    new_password: str = Field(..., min_length=6)
    otp: str


class AddressItem(BaseModel):
    id: Optional[str] = None
    label: str = "Home"
    address: str
    landmark: Optional[str] = ""


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None


class AdminLogin(BaseModel):
    user_id: Optional[str] = None
    email: Optional[str] = None
    password: str
    replace_oldest: bool = False


class AdminPasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)


# --- Categories & Products ---
class CategoryCreate(BaseModel):
    name: str
    description: str = ""
    image_url: str = ""
    display_order: int = 0
    is_active: bool = True


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None


class ProductCreate(BaseModel):
    category_id: str
    name: str
    description: str = ""
    price: float = Field(..., ge=0)
    image_url: str = ""
    is_veg: bool = True
    is_active: bool = True
    is_available: bool = True
    is_popular: bool = False
    is_recommended: bool = False
    is_best_seller: bool = False


class ProductUpdate(BaseModel):
    category_id: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = Field(None, ge=0)
    image_url: Optional[str] = None
    is_veg: Optional[bool] = None
    is_active: Optional[bool] = None
    is_available: Optional[bool] = None
    is_popular: Optional[bool] = None
    is_recommended: Optional[bool] = None
    is_best_seller: Optional[bool] = None


# --- Cart ---
class CartItemIn(BaseModel):
    product_id: str
    quantity: int = Field(..., ge=0)
    special_instructions: str = ""


class CartSyncIn(BaseModel):
    items: List[CartItemIn]
    coupon_code: Optional[str] = None


# --- Orders ---
class OrderItemIn(BaseModel):
    product_id: str
    quantity: int = Field(..., gt=0)
    special_instructions: str = ""


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2)
    customer_phone: str = Field(..., min_length=10)
    items: List[OrderItemIn] = Field(..., min_length=1)
    order_type: str = "pickup"  # pickup, delivery, dine_in
    delivery_address: str = ""
    table_number: str = ""
    special_instructions: str = ""
    payment_method: str = "UPI"  # UPI, Google Pay, PhonePe, Paytm, Razorpay, Cash on Pickup, Cash on Delivery
    coupon_code: Optional[str] = None


class OrderStatusUpdate(BaseModel):
    order_status: str  # accepted, preparing, ready, out_for_delivery, completed, rejected, cancelled
    rejection_reason: str = ""


# --- Payments ---
class PaymentVerifyIn(BaseModel):
    order_id: str
    method: str
    transaction_ref: str = ""
    razorpay_order_id: str = ""
    razorpay_payment_id: str = ""
    razorpay_signature: str = ""


class ManualPaymentIn(BaseModel):
    order_id: str
    method: str
    transaction_ref: str = ""
    notes: str = ""


class RefundIn(BaseModel):
    notes: str = "Refund processed by admin"


# --- Coupons ---
class CouponCreate(BaseModel):
    code: str
    description: str = ""
    discount_type: str = "percentage"  # percentage | fixed
    discount_value: float = Field(..., gt=0)
    min_order_amount: float = Field(0.0, ge=0)
    max_discount: Optional[float] = None
    start_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    is_active: bool = True


class CouponUpdate(BaseModel):
    description: Optional[str] = None
    discount_type: Optional[str] = None
    discount_value: Optional[float] = None
    min_order_amount: Optional[float] = None
    max_discount: Optional[float] = None
    start_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    is_active: Optional[bool] = None


class CouponValidateIn(BaseModel):
    code: str
    subtotal: float


# --- Reviews ---
class ReviewCreate(BaseModel):
    product_id: str
    rating: int = Field(..., ge=1, le=5)
    comment: str = ""


# --- Settings ---
class SettingsUpdate(BaseModel):
    values: dict[str, Any]


# --- Inventory ---
class InventoryItemCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    category: str = "General"
    count: float = Field(..., ge=0)
    unit: str = "pcs"
    price: float = Field(..., ge=0)
    stock_date: str
    expiry_date: Optional[str] = None
    notes: str = ""


class InventoryItemUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=160)
    category: Optional[str] = None
    count: Optional[float] = Field(None, ge=0)
    unit: Optional[str] = None
    price: Optional[float] = Field(None, ge=0)
    stock_date: Optional[str] = None
    expiry_date: Optional[str] = None
    notes: Optional[str] = None
