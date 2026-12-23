from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.security import get_current_admin, get_current_user
from app.database.db import get_db
from app.models.models import Notification, User

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


def serialize_notif(n: Notification) -> dict:
    return {
        "id": n.id,
        "title": n.title,
        "message": n.message,
        "order_id": n.order_id,
        "is_read": n.is_read,
        "created_at": n.created_at.isoformat() if n.created_at else None,
    }


@router.get("/my")
def get_my_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notifs = (
        db.query(Notification)
        .filter(Notification.recipient_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(30)
        .all()
    )
    return [serialize_notif(n) for n in notifs]


@router.post("/my/read-all")
def mark_my_read(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.recipient_id == user.id).update({"is_read": True})
    db.commit()
    return {"message": "All marked as read"}


@router.get("/admin")
def get_admin_notifications(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    notifs = (
        db.query(Notification)
        .filter(Notification.recipient_id == "admin")
        .order_by(Notification.created_at.desc())
        .limit(40)
        .all()
    )
    return [serialize_notif(n) for n in notifs]


@router.post("/admin/read-all")
def mark_admin_read(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.recipient_id == "admin").update({"is_read": True})
    db.commit()
    return {"message": "All marked as read"}
