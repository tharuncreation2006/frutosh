import io
from datetime import datetime, timedelta, timezone
from collections import defaultdict
from sqlalchemy.orm import Session
from openpyxl import Workbook
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from app.models.models import Category, Order, Payment, Product


def compute_analytics(db: Session) -> dict:
    orders = db.query(Order).all()
    products = db.query(Product).all()
    categories = {c.id: c.name for c in db.query(Category).all()}
    prod_cat = {p.id: categories.get(p.category_id, "Other") for p in products}

    now = datetime.now(timezone.utc)
    today_str = now.date().isoformat()
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)

    valid_statuses = {"placed", "accepted", "preparing", "ready", "out_for_delivery", "completed"}

    today_orders = []
    valid_orders = []
    pending_orders = []
    completed_orders = []
    cancelled_orders = []
    pending_payments = []

    daily_rev_map = defaultdict(float)
    product_sales = defaultdict(lambda: {"name": "", "quantity": 0, "revenue": 0.0})
    category_sales = defaultdict(lambda: {"category": "", "quantity": 0, "revenue": 0.0})
    payment_stats = defaultdict(lambda: {"method": "", "count": 0, "amount": 0.0})

    weekly_revenue = 0.0
    monthly_revenue = 0.0

    for o in orders:
        created = o.created_at.replace(tzinfo=timezone.utc) if o.created_at.tzinfo is None else o.created_at
        day_key = created.date().isoformat()

        if day_key == today_str:
            today_orders.append(o)

        if o.order_status in ("cancelled", "rejected"):
            cancelled_orders.append(o)
        else:
            valid_orders.append(o)
            daily_rev_map[day_key] += o.total_amount
            if created >= week_ago:
                weekly_revenue += o.total_amount
            if created >= month_ago:
                monthly_revenue += o.total_amount

            for item in (o.items or []):
                pid = item.get("product_id", item.get("product_name"))
                pname = item.get("product_name", "Item")
                qty = int(item.get("quantity", 0))
                tot = float(item.get("total", 0.0))

                product_sales[pid]["name"] = pname
                product_sales[pid]["quantity"] += qty
                product_sales[pid]["revenue"] += tot

                cname = prod_cat.get(pid, "Other")
                category_sales[cname]["category"] = cname
                category_sales[cname]["quantity"] += qty
                category_sales[cname]["revenue"] += tot

        if o.order_status == "placed":
            pending_orders.append(o)
        if o.order_status == "completed":
            completed_orders.append(o)
        if o.payment_status == "pending" and o.order_status not in ("cancelled", "rejected"):
            pending_payments.append(o)

        pm = o.payment_method or "UPI"
        if o.order_status not in ("cancelled", "rejected"):
            payment_stats[pm]["method"] = pm
            payment_stats[pm]["count"] += 1
            payment_stats[pm]["amount"] += o.total_amount

    today_revenue = sum(o.total_amount for o in today_orders if o.order_status in valid_statuses)
    total_revenue = sum(o.total_amount for o in valid_orders)
    active_products = sum(1 for p in products if p.is_active and p.is_available and p.price > 0)

    sorted_products = sorted(product_sales.values(), key=lambda x: x["quantity"], reverse=True)
    best_sellers = sorted_products[:10]
    low_sellers = sorted(product_sales.values(), key=lambda x: x["quantity"])[:5]

    daily_series = [
        {"date": d, "revenue": round(v, 2)}
        for d, v in sorted(daily_rev_map.items())[-14:]
    ]

    return {
        "kpis": {
            "today_orders": len(today_orders),
            "today_revenue": round(today_revenue, 2),
            "pending_orders": len(pending_orders),
            "active_products": active_products,
            "total_products": len(products),
            "total_orders": len(orders),
            "completed_orders": len(completed_orders),
            "cancelled_orders": len(cancelled_orders),
            "pending_payments": len(pending_payments),
            "total_revenue": round(total_revenue, 2),
            "weekly_revenue": round(weekly_revenue, 2),
            "monthly_revenue": round(monthly_revenue, 2),
        },
        "daily_sales": daily_series,
        "best_sellers": best_sellers,
        "low_sellers": low_sellers,
        "category_sales": sorted(category_sales.values(), key=lambda x: x["revenue"], reverse=True),
        "payment_stats": list(payment_stats.values()),
    }


def export_excel_report(db: Session) -> bytes:
    data = compute_analytics(db)
    wb = Workbook()

    ws_summary = wb.active
    ws_summary.title = "KPI Summary"
    ws_summary.append(["Metric", "Value"])
    for k, v in data["kpis"].items():
        ws_summary.append([k.replace("_", " ").title(), v])

    ws_orders = wb.create_sheet("Orders")
    ws_orders.append(["Order ID", "Customer", "Phone", "Type", "Status", "Payment Method", "Payment Status", "Total (INR)", "Created At"])
    for o in db.query(Order).order_by(Order.created_at.desc()).all():
        ws_orders.append([
            o.order_id,
            o.customer_name,
            o.customer_phone,
            o.order_type,
            o.order_status,
            o.payment_method,
            o.payment_status,
            o.total_amount,
            o.created_at.isoformat() if o.created_at else "",
        ])

    ws_products = wb.create_sheet("Product Sales")
    ws_products.append(["Product Name", "Quantity Sold", "Revenue (INR)"])
    for item in data["best_sellers"]:
        ws_products.append([item["name"], item["quantity"], item["revenue"]])

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def export_pdf_report(db: Session) -> bytes:
    data = compute_analytics(db)
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4

    y = height - 50
    c.setFont("Helvetica-Bold", 18)
    c.drawString(50, y, "FRUTOSH CAFE - Sales & Operations Report")
    y -= 20
    c.setFont("Helvetica", 10)
    c.drawString(50, y, f"Freshness with Personal Touch | Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}")
    y -= 30

    c.setFont("Helvetica-Bold", 13)
    c.drawString(50, y, "Key Performance Indicators")
    y -= 18
    c.setFont("Helvetica", 11)
    for k, v in data["kpis"].items():
        label = k.replace("_", " ").title()
        val_str = f"INR {v:,.2f}" if "revenue" in k else str(v)
        c.drawString(60, y, f"{label}: {val_str}")
        y -= 16
        if y < 80:
            c.showPage()
            y = height - 50

    y -= 14
    c.setFont("Helvetica-Bold", 13)
    c.drawString(50, y, "Best Selling Items")
    y -= 18
    c.setFont("Helvetica", 11)
    for item in data["best_sellers"]:
        c.drawString(60, y, f"{item['name']} — {item['quantity']} sold (INR {item['revenue']:,.2f})")
        y -= 16
        if y < 80:
            c.showPage()
            y = height - 50

    c.save()
    return buf.getvalue()


def get_sales_report(
    db: Session,
    start_date: str | None = None,
    end_date: str | None = None,
    tz_offset_minutes: int = 330,
) -> dict:
    """Computes printable sales summary, item breakdown, and orders for a date or date range."""
    offset = timedelta(minutes=tz_offset_minutes)
    local_today = (datetime.now(timezone.utc) + offset).date().isoformat()
    start_str = (start_date or local_today).strip()
    end_str = (end_date or start_str).strip()
    if end_str < start_str:
        start_str, end_str = end_str, start_str

    orders = db.query(Order).order_by(Order.created_at.desc()).all()

    matched_orders = []
    valid_orders = 0
    completed_orders = 0
    cancelled_orders = 0
    gross_sales = 0.0
    subtotal_sum = 0.0
    tax_sum = 0.0
    discount_sum = 0.0
    delivery_sum = 0.0
    paid_amount = 0.0
    pending_amount = 0.0

    payment_map = defaultdict(lambda: {"method": "", "count": 0, "amount": 0.0})
    item_map = defaultdict(lambda: {"name": "", "quantity": 0, "revenue": 0.0})

    for o in orders:
        created_utc = o.created_at.replace(tzinfo=timezone.utc) if o.created_at.tzinfo is None else o.created_at
        local_dt = created_utc + offset
        day_str = local_dt.date().isoformat()
        if not (start_str <= day_str <= end_str):
            continue

        is_closed = o.order_status in ("cancelled", "rejected")
        if is_closed:
            cancelled_orders += 1
        else:
            valid_orders += 1
            gross_sales += float(o.total_amount or 0)
            subtotal_sum += float(o.subtotal or 0)
            tax_sum += float(o.tax_amount or 0)
            discount_sum += float(o.discount or 0)
            delivery_sum += float(o.delivery_charge or 0)
            if o.payment_status == "paid":
                paid_amount += float(o.total_amount or 0)
            else:
                pending_amount += float(o.total_amount or 0)

            pm = o.payment_method or "UPI"
            payment_map[pm]["method"] = pm
            payment_map[pm]["count"] += 1
            payment_map[pm]["amount"] += float(o.total_amount or 0)

            for it in (o.items or []):
                pid = it.get("product_id", it.get("product_name"))
                item_map[pid]["name"] = it.get("product_name", "Item")
                item_map[pid]["quantity"] += int(it.get("quantity", 0))
                item_map[pid]["revenue"] += float(it.get("total", 0.0))

        if o.order_status == "completed":
            completed_orders += 1

        matched_orders.append({
            "order_id": o.order_id,
            "customer_name": o.customer_name,
            "customer_phone": o.customer_phone,
            "order_type": o.order_type,
            "order_status": o.order_status,
            "payment_method": o.payment_method,
            "payment_status": o.payment_status,
            "subtotal": o.subtotal,
            "tax_amount": o.tax_amount,
            "discount": o.discount,
            "delivery_charge": o.delivery_charge,
            "total_amount": o.total_amount,
            "items_count": sum(int(i.get("quantity", 0)) for i in (o.items or [])),
            "created_at": o.created_at.isoformat() if o.created_at else None,
            "local_time": local_dt.strftime("%Y-%m-%d %I:%M %p"),
        })

    item_sales = sorted(
        (
            {"name": v["name"], "quantity": v["quantity"], "revenue": round(v["revenue"], 2)}
            for v in item_map.values()
        ),
        key=lambda x: (x["revenue"], x["quantity"]),
        reverse=True,
    )
    payment_breakdown = [
        {"method": v["method"], "count": v["count"], "amount": round(v["amount"], 2)}
        for v in payment_map.values()
    ]

    return {
        "start_date": start_str,
        "end_date": end_str,
        "summary": {
            "total_orders": len(matched_orders),
            "valid_orders": valid_orders,
            "completed_orders": completed_orders,
            "cancelled_orders": cancelled_orders,
            "subtotal": round(subtotal_sum, 2),
            "tax_amount": round(tax_sum, 2),
            "discount": round(discount_sum, 2),
            "delivery_charge": round(delivery_sum, 2),
            "gross_sales": round(gross_sales, 2),
            "paid_amount": round(paid_amount, 2),
            "pending_amount": round(pending_amount, 2),
        },
        "payment_breakdown": payment_breakdown,
        "item_sales": item_sales,
        "orders": matched_orders,
    }
