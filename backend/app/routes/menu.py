import os
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.security import get_current_admin
from app.core.websocket import ws_manager
from app.database.db import get_db
from app.database.seed import slugify
from app.models.models import Category, Product
from app.schemas.schemas import CategoryCreate, CategoryUpdate, ProductCreate, ProductUpdate

router = APIRouter(prefix="/api/menu", tags=["Menu"])


def serialize_product(p: Product, cat_name: str = "") -> dict:
    return {
        "id": p.id,
        "category_id": p.category_id,
        "category_name": cat_name or (p.category.name if p.category else ""),
        "name": p.name,
        "description": p.description,
        "price": p.price,
        "image_url": p.image_url,
        "is_veg": p.is_veg,
        "is_active": p.is_active,
        "is_available": p.is_available,
        "is_popular": p.is_popular,
        "is_recommended": p.is_recommended,
        "is_best_seller": p.is_best_seller,
        "price_pending": p.price_pending or p.price <= 0,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


@router.get("/categories")
def list_public_categories(db: Session = Depends(get_db)):
    cats = (
        db.query(Category)
        .filter(Category.is_active == True)
        .order_by(Category.display_order.asc())
        .all()
    )
    return [
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "description": c.description,
            "image_url": c.image_url,
            "display_order": c.display_order,
            "is_active": c.is_active,
        }
        for c in cats
    ]


@router.get("/products")
def list_public_products(category_id: str | None = None, search: str | None = None, db: Session = Depends(get_db)):
    """Returns active products for the customer app (only priced & active items, with sold-out status visible)."""
    q = db.query(Product).filter(Product.is_active == True, Product.price > 0)
    if category_id:
        q = q.filter(Product.category_id == category_id)
    if search:
        q = q.filter(Product.name.ilike(f"%{search.strip()}%"))
    products = q.order_by(Product.created_at.desc()).all()
    return [serialize_product(p) for p in products]


@router.get("/products/{product_id}")
def get_public_product(product_id: str, db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return serialize_product(p)


# --- Admin Menu Management ---
@router.get("/admin/all")
def admin_list_menu(admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    cats = db.query(Category).order_by(Category.display_order.asc()).all()
    prods = db.query(Product).order_by(Product.name.asc()).all()
    return {
        "categories": [
            {
                "id": c.id,
                "name": c.name,
                "slug": c.slug,
                "description": c.description,
                "image_url": c.image_url,
                "display_order": c.display_order,
                "is_active": c.is_active,
            }
            for c in cats
        ],
        "products": [serialize_product(p) for p in prods],
    }


@router.post("/admin/categories")
async def create_category(payload: CategoryCreate, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    slug = slugify(payload.name)
    cid = f"cat-{slug}"
    if db.query(Category).filter(Category.id == cid).first():
        cid = f"cat-{slug}-{uuid.uuid4().hex[:4]}"
    cat = Category(
        id=cid,
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        image_url=payload.image_url,
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    await ws_manager.broadcast_public({"type": "menu_updated"})
    return cat


@router.put("/admin/categories/{cat_id}")
async def update_category(cat_id: str, payload: CategoryUpdate, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    await ws_manager.broadcast_public({"type": "menu_updated"})
    return cat


@router.post("/admin/products")
async def create_product(payload: ProductCreate, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    pid = f"prod-{slugify(payload.name)}"
    if db.query(Product).filter(Product.id == pid).first():
        pid = f"prod-{slugify(payload.name)}-{uuid.uuid4().hex[:4]}"

    price_pending = payload.price <= 0
    prod = Product(
        id=pid,
        category_id=payload.category_id,
        name=payload.name.strip(),
        description=payload.description,
        price=payload.price,
        image_url=payload.image_url,
        is_veg=payload.is_veg,
        is_active=payload.is_active,
        is_available=False if price_pending else payload.is_available,
        is_popular=payload.is_popular,
        is_recommended=payload.is_recommended,
        is_best_seller=payload.is_best_seller,
        price_pending=price_pending,
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    await ws_manager.broadcast_public({"type": "menu_updated"})
    return serialize_product(prod)


@router.put("/admin/products/{product_id}")
async def update_product(product_id: str, payload: ProductUpdate, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(prod, k, v)
    if "price" in data:
        prod.price_pending = prod.price <= 0
        if prod.price > 0 and "is_available" not in data:
            prod.is_available = True
        elif prod.price <= 0:
            prod.is_available = False
    db.commit()
    db.refresh(prod)
    await ws_manager.broadcast_public({"type": "menu_updated"})
    return serialize_product(prod)


@router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, admin=Depends(get_current_admin), db: Session = Depends(get_db)):
    prod = db.query(Product).filter(Product.id == product_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(prod)
    db.commit()
    await ws_manager.broadcast_public({"type": "menu_updated"})
    return {"message": "Product deleted"}


@router.post("/admin/upload-image")
async def upload_product_image(file: UploadFile = File(...), admin=Depends(get_current_admin)):
    ext = os.path.splitext(file.filename or "img.png")[1] or ".png"
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(settings.UPLOAD_DIR, filename)
    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)
    return {"image_url": f"/uploads/{filename}"}
