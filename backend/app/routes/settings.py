from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.security import get_current_admin
from app.database.db import get_db
from app.models.models import ShopSetting
from app.schemas.schemas import SettingsUpdate

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("")
def get_public_settings(db: Session = Depends(get_db)):
    rows = db.query(ShopSetting).all()
    return {
        r.key: (r.value.get("val") if isinstance(r.value, dict) and "val" in r.value else r.value)
        for r in rows
    }


@router.put("/admin")
def update_settings(payload: SettingsUpdate, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    for k, v in payload.values.items():
        row = db.query(ShopSetting).filter(ShopSetting.key == k).first()
        if row:
            row.value = {"val": v}
        else:
            db.add(ShopSetting(key=k, value={"val": v}))
    db.commit()
    return get_public_settings(db)
