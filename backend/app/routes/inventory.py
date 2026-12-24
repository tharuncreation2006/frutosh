import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.security import get_current_admin
from app.database.db import get_db
from app.models.models import InventoryItem
from app.schemas.schemas import InventoryItemCreate, InventoryItemUpdate

router = APIRouter(prefix="/api/inventory", tags=["Inventory"])


def serialize_inventory(item: InventoryItem) -> dict:
    return {
        "id": item.id,
        "name": item.name,
        "category": item.category or "General",
        "count": item.count,
        "unit": item.unit or "pcs",
        "price": item.price,
        "stock_date": item.stock_date,
        "expiry_date": item.expiry_date or "",
        "notes": item.notes or "",
        "created_at": item.created_at.isoformat() if item.created_at else None,
        "updated_at": item.updated_at.isoformat() if item.updated_at else None,
    }


@router.get("/admin")
def list_inventory(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    items = db.query(InventoryItem).order_by(InventoryItem.created_at.desc()).all()
    return [serialize_inventory(i) for i in items]


@router.post("/admin")
def create_inventory_item(
    payload: InventoryItemCreate,
    admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = InventoryItem(
        id=f"INV-{uuid.uuid4().hex[:8].upper()}",
        name=payload.name.strip(),
        category=(payload.category or "General").strip(),
        count=float(payload.count),
        unit=(payload.unit or "pcs").strip(),
        price=float(payload.price),
        stock_date=payload.stock_date.strip(),
        expiry_date=payload.expiry_date.strip() if payload.expiry_date else None,
        notes=(payload.notes or "").strip(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return serialize_inventory(item)


@router.put("/admin/{item_id}")
def update_inventory_item(
    item_id: str,
    payload: InventoryItemUpdate,
    admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")

    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        if k == "name" and v is not None:
            setattr(item, k, v.strip())
        elif k == "expiry_date":
            setattr(item, k, v.strip() if v else None)
        elif k in ("category", "unit", "stock_date", "notes") and v is not None:
            setattr(item, k, v.strip())
        elif v is not None:
            setattr(item, k, v)

    db.commit()
    db.refresh(item)
    return serialize_inventory(item)


@router.delete("/admin/{item_id}")
def delete_inventory_item(
    item_id: str,
    admin=Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    db.delete(item)
    db.commit()
    return {"message": "Inventory item deleted"}
