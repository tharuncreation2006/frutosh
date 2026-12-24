from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from app.core.security import get_current_admin
from app.database.db import get_db
from app.models.models import Order, User
from app.services.report_service import compute_analytics, export_excel_report, export_pdf_report, get_sales_report

router = APIRouter(prefix="/api/admin", tags=["Admin Analytics & Customers"])


@router.get("/analytics")
def get_analytics(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    return compute_analytics(db)


@router.get("/sales-report")
def sales_report(
    start_date: str | None = None,
    end_date: str | None = None,
    tz_offset_minutes: int = 330,
    admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return get_sales_report(db, start_date=start_date, end_date=end_date, tz_offset_minutes=tz_offset_minutes)


@router.get("/reports/excel")
def download_excel_report(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    content = export_excel_report(db)
    return Response(
        content=content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=frutosh_cafe_report.xlsx"},
    )


@router.get("/reports/pdf")
def download_pdf_report(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    content = export_pdf_report(db)
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=frutosh_cafe_report.pdf"},
    )


@router.get("/customers")
def list_customers(search: str | None = None, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    q = db.query(User)
    if search:
        s = f"%{search.strip()}%"
        q = q.filter((User.name.ilike(s)) | (User.phone.ilike(s)) | (User.email.ilike(s)))
    users = q.order_by(User.created_at.desc()).all()

    result = []
    for u in users:
        orders = db.query(Order).filter(Order.customer_id == u.id).order_by(Order.created_at.desc()).all()
        total_spent = sum(o.total_amount for o in orders if o.order_status not in ("cancelled", "rejected"))
        result.append({
            "id": u.id,
            "name": u.name,
            "phone": u.phone,
            "email": u.email,
            "addresses": u.addresses or [],
            "is_blocked": u.is_blocked,
            "order_count": len(orders),
            "total_spent": round(total_spent, 2),
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "recent_orders": [
                {
                    "order_id": o.order_id,
                    "total_amount": o.total_amount,
                    "order_status": o.order_status,
                    "created_at": o.created_at.isoformat() if o.created_at else None,
                }
                for o in orders[:5]
            ],
        })
    return result


@router.post("/customers/{customer_id}/toggle-block")
def toggle_customer_block(customer_id: str, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == customer_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Customer not found")
    user.is_blocked = not user.is_blocked
    db.commit()
    return {"id": user.id, "is_blocked": user.is_blocked}
