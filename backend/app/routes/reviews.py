import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.security import get_current_user
from app.database.db import get_db
from app.models.models import Review, User
from app.schemas.schemas import ReviewCreate

router = APIRouter(prefix="/api/reviews", tags=["Reviews"])


@router.get("/product/{product_id}")
def get_product_reviews(product_id: str, db: Session = Depends(get_db)):
    reviews = (
        db.query(Review)
        .filter(Review.product_id == product_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    avg = round(sum(r.rating for r in reviews) / len(reviews), 1) if reviews else 0.0
    return {
        "average_rating": avg,
        "total_reviews": len(reviews),
        "reviews": [
            {
                "id": r.id,
                "product_id": r.product_id,
                "customer_name": r.customer_name,
                "rating": r.rating,
                "comment": r.comment,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in reviews
        ],
    }


@router.post("")
def create_review(payload: ReviewCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rev = Review(
        id=f"REV-{uuid.uuid4().hex[:8].upper()}",
        product_id=payload.product_id,
        customer_id=user.id,
        customer_name=user.name,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(rev)
    db.commit()
    db.refresh(rev)
    return {
        "id": rev.id,
        "product_id": rev.product_id,
        "customer_name": rev.customer_name,
        "rating": rev.rating,
        "comment": rev.comment,
        "created_at": rev.created_at.isoformat() if rev.created_at else None,
    }
