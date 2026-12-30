import uuid
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.models.models import (
    Admin,
    Category,
    Coupon,
    Product,
    ShopSetting,
    User,
)
from app.core.security import hash_password


def slugify(text: str) -> str:
    return (
        text.lower()
        .replace("&", "and")
        .replace(" ", "-")
        .replace("--", "-")
        .strip("-")
    )


MENU_DATA = [
    (
        "Mojito",
        "Refreshing chilled mocktails crafted with mint, citrus & fizz",
        "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&w=600&q=80",
        [
            ("Blue Lagoon", 100, True, "Electric blue curacao mocktail with zesty lemon and crushed ice.", True, False, True, "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80"),
            ("Green Apple", 100, True, "Crisp green apple fizz muddled with fresh mint and lime.", False, True, False, "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=600&q=80"),
            ("Blackberry", 80, True, "Rich blackberry cooler balanced with tangy lemon and mint leaves.", False, False, False, "https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?auto=format&fit=crop&w=600&q=80"),
            ("Litchi", 80, True, "Sweet tropical litchi refresher served over crushed ice.", False, False, False, "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80"),
            ("Lemon Mint", 80, True, "Classic freshly muddled lemon and garden mint mojito.", True, False, True, "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80"),
            ("Dew Lagoon", 100, True, "Citrus dew fusion mocktail with a cool tropical twist.", False, False, False, "https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=600&q=80"),
            ("Sunset Mojito", 100, True, "Layered citrus and berry sunset mocktail with sparkling soda.", False, True, False, "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80"),
            ("Sky Dual Layer", 100, True, "Signature dual-tone blue & citrus sparkling refresher.", False, False, False, "https://images.unsplash.com/photo-1560512823-829485b8bf24?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Milkshakes & Juice",
        "Thick creamy milkshakes and signature fresh fruit blends",
        "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80",
        [
            ("Classic Milo Shake", 100, True, "Rich malted chocolate Milo blended with chilled milk & cream.", True, False, True, "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80"),
            ("Boost Ice Cream Shake", 100, True, "Energy-packed Boost milkshake topped with creamy ice cream.", False, True, False, "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80"),
            ("Chocolate Shake", 70, True, "Velvety Belgian-style chocolate milkshake.", False, False, False, "https://images.unsplash.com/photo-1541658016709-82535e94bc69?auto=format&fit=crop&w=600&q=80"),
            ("Oreo Shake", 80, True, "Crunchy Oreo cookies spun into thick vanilla cream.", True, True, True, "https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=600&q=80"),
            ("Strawberry Shake", 60, True, "Sweet strawberry milkshake finished with berry drizzle.", False, False, False, "https://images.unsplash.com/photo-1579954115545-a95591f28bfc?auto=format&fit=crop&w=600&q=80"),
            ("Avocado Shake", 100, True, "Smooth, creamy butter-fruit avocado shake lightly sweetened.", False, True, False, "https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?auto=format&fit=crop&w=600&q=80"),
            ("Vanilla Choco Crunchy Shake", 100, True, "Classic vanilla shake loaded with crispy chocolate bits.", False, False, False, "https://images.unsplash.com/photo-1553787499-6f9133860278?auto=format&fit=crop&w=600&q=80"),
            ("Madurai Mappilai Juice", 150, True, "Red Banana + Nuts with Honey.", True, True, True, "https://images.unsplash.com/photo-1610970881699-44a5587cabec?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Burgers",
        "Juicy handcrafted burgers in toasted brioche buns",
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80",
        [
            ("Veg Burger", 100, True, "Crispy herb vegetable patty with cheese, lettuce & house sauce.", True, False, True, "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Burger", 120, False, "Tender spiced chicken patty with melted cheese & garlic mayo.", True, False, False, "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80"),
            ("Zinger Chicken Burger", 150, False, "Extra-crispy golden fried zinger fillet with fiery mayo & slaw.", True, True, True, "https://images.unsplash.com/photo-1615297928064-24977384d0da?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Maggi",
        "Steaming café-style masala Maggi bowls",
        "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=600&q=80",
        [
            ("Veg Maggi", 50, True, "Classic masala Maggi tossed with garden vegetables.", False, False, False, "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=600&q=80"),
            ("Veg Cheese Maggi", 70, True, "Veg masala Maggi topped with rich melted cheddar cheese.", True, False, True, "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80"),
            ("Egg Maggi", 60, False, "Street-style masala Maggi scrambled with farm-fresh egg.", False, False, False, "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Maggi", 80, False, "Masala Maggi loaded with tender spiced chicken chunks.", False, False, False, "https://images.unsplash.com/photo-1617093727343-374698b1b08d?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Cheese Maggi", 100, False, "Rich cheesy chicken Maggi with herbs and signature spices.", False, True, False, "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Pasta",
        "Creamy, rich café-style pasta bowls",
        "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80",
        [
            ("Chicken Cheesy Pasta", 120, False, "Penne tossed in creamy Alfredo cheese sauce with grilled chicken.", False, True, False, "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80"),
            ("Fried Chicken Loaded Pasta", 150, False, "Rich cheesy pasta crowned with crispy golden fried chicken strips.", True, True, True, "https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Bites & Momos",
        "Steamed, fried & saucy momos and crispy golden nuggets",
        "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?auto=format&fit=crop&w=600&q=80",
        [
            ("Paneer Momos", 100, True, "Soft dumplings stuffed with spiced cottage cheese & herbs.", True, False, False, "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?auto=format&fit=crop&w=600&q=80"),
            ("Cheese Corn Momos", 120, True, "Golden momos filled with sweet corn & gooey mozzarella.", False, True, False, "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Momos", 120, False, "Juicy minced chicken momos served with fiery red chutney.", True, False, True, "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Cheese Loaded Fried Momos", 150, False, "Crispy fried chicken momos drenched in melted cheese sauce.", True, True, True, "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80"),
            ("Spicy Saucy Momos", 140, True, "Tossed in house schezwan-garlic glaze with sesame seeds.", False, False, False, "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?auto=format&fit=crop&w=600&q=80"),
            ("Veg Nuggets", 100, True, "Crispy golden vegetable nuggets served with tangy dip.", False, False, False, "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Nuggets", 120, False, "Crunchy tender chicken breast nuggets with garlic mayo.", False, False, False, "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Pizza",
        "Stone-baked personal pizzas with bubbling mozzarella",
        "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80",
        [
            ("Paneer Pizza", 150, True, "Tandoori-spiced paneer cubes, bell peppers & mozzarella.", True, True, True, "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Pizza", 150, False, "Roast chicken, onions, oregano & rich mozzarella crust.", True, False, True, "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80"),
            ("Cheesy Corn Pizza", 120, True, "Golden sweet corn kernels over double mozzarella cheese.", False, False, False, "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Sandwiches",
        "Grilled café club sandwiches with house spreads",
        "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80",
        [
            ("Veg Sandwich", 60, True, "Crisp cucumber, tomato, mint chutney & toasted bread.", False, False, False, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80"),
            ("Paneer Sandwich", 80, True, "Grilled spiced paneer & veggies layered with creamy mayo.", False, False, False, "https://images.unsplash.com/photo-1553909489-cd47e0907980?auto=format&fit=crop&w=600&q=80"),
            ("Cheese Corn Sandwich", 80, True, "Sweet corn & melted cheese grilled to golden perfection.", True, False, False, "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Sandwich", 80, False, "Shredded herb chicken with pepper mayo on toasted bread.", False, False, False, "https://images.unsplash.com/photo-1550507992-eb63ffee0847?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Cheese Sandwich", 100, False, "Double-grilled chicken and melted cheese club sandwich.", True, True, True, "https://images.unsplash.com/photo-1550507992-eb63ffee0847?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Omelettes",
        "Fluffy toasted bread omelettes made fresh to order",
        "https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=600&q=80",
        [
            ("Bread Omelette", 50, False, "Classic spiced masala omelette folded with butter-toasted bread.", False, False, False, "https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=600&q=80"),
            ("Cheese Bread Omelette", 70, False, "Fluffy omelette stuffed with gooey cheddar & toasted bread.", True, False, False, "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Cheese Bread Omelette", 100, False, "Hearty chicken & cheese omelette grilled inside butter bread.", False, True, False, "https://images.unsplash.com/photo-1510693206972-df098062cb71?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Wraps",
        "Warm tortilla wraps packed with fresh fillings",
        "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80",
        [
            ("Veg Wrap", 60, True, "Crispy garden veggies, crunchy slaw & mint-mayo in a warm wrap.", False, False, False, "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Cheese Wrap", 100, False, "Grilled chicken strips, melted cheese & chipotle dressing.", True, True, True, "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=600&q=80"),
            ("Paneer Wrap", 120, True, "Char-grilled paneer tikka, onions & tangy sauce.", False, True, False, "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Ice Creams",
        "Creamy scoops (Admin sets prices before enabling online ordering)",
        "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=600&q=80",
        [
            ("Strawberry Ice Cream", 0, True, "Classic creamy strawberry scoop. Price to be set by shop admin.", False, False, False, "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=600&q=80"),
            ("Chocolate Ice Cream", 0, True, "Rich dark chocolate ice cream scoop. Price to be set by shop admin.", False, False, False, "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80"),
            ("Butter Scotch Ice Cream", 0, True, "Crunchy caramel butterscotch scoop. Price to be set by shop admin.", False, False, False, "https://images.unsplash.com/photo-1570197788417-0e82375c9371?auto=format&fit=crop&w=600&q=80"),
            ("Mango Ice Cream", 0, True, "Alphonso mango ice cream scoop. Price to be set by shop admin.", False, False, False, "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?auto=format&fit=crop&w=600&q=80"),
            ("Blackcurrant Ice Cream", 0, True, "Tangy blackcurrant ice cream scoop. Price to be set by shop admin.", False, False, False, "https://images.unsplash.com/photo-1560008581-09826d1de69e?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "French Fries",
        "Crispy golden fries with signature seasonings & loaded toppings",
        "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80",
        [
            ("Cheese Masala Fries", 100, True, "Crispy fries dusted with Indian masala & drizzled with cheese.", False, False, False, "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80"),
            ("Nashville French Fries", 100, True, "Hot Nashville-spiced fries with smoky heat.", False, True, False, "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=600&q=80"),
            ("Chipotle French Fries", 100, True, "Golden fries drizzled with creamy smoky chipotle sauce.", False, False, False, "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80"),
            ("Cheesy Fries", 110, True, "Loaded with warm liquid cheddar & mozzarella blend.", True, False, True, "https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=600&q=80"),
            ("BBQ Fries", 120, True, "Sweet & smoky BBQ glazed crispy fries.", False, False, False, "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=600&q=80"),
            ("Chicken Overloaded Fries", 150, False, "Crispy fries heaped with popcorn chicken, cheese & sauces.", True, True, True, "https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=600&q=80"),
            ("Salted Fries", 80, True, "Classic sea-salted golden potato fries.", False, False, False, "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80"),
            ("Peri Peri Fries", 90, True, "Zesty African peri-peri spiced crispy fries.", True, False, True, "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=600&q=80"),
            ("Overloaded Saucy Fries", 130, True, "Signature fries drenched in triple-cheese & house sauces.", False, True, False, "https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=600&q=80"),
        ],
    ),
    (
        "Dips",
        "Creamy, tangy & savory café dips to pair with fries, momos & bites",
        "",
        [
            ("Cheese", 0, True, "Rich, creamy melted cheese dip. Price to be set by shop admin.", False, False, False, ""),
            ("Mayo", 0, True, "Smooth and creamy classic mayonnaise dip. Price to be set by shop admin.", False, False, False, ""),
            ("Mint Mayo", 0, True, "Refreshing garden mint blended with creamy mayo. Price to be set by shop admin.", False, False, False, ""),
            ("Tomato Ketchup", 0, True, "Classic tangy tomato ketchup dip. Price to be set by shop admin.", False, False, False, ""),
        ],
    ),
]


def _insert_menu_entry(db: Session, order_idx: int, cat_name: str, cat_desc: str, cat_img: str, items: list):
    cat_id = f"cat-{slugify(cat_name)}"
    category = Category(
        id=cat_id,
        name=cat_name,
        slug=slugify(cat_name),
        description=cat_desc,
        image_url=cat_img,
        display_order=order_idx,
        is_active=True,
    )
    db.add(category)
    db.flush()

    for item_name, price, is_veg, desc, is_pop, is_rec, is_best, img in items:
        prod_id = f"prod-{slugify(item_name)}"
        price_pending = price <= 0
        product = Product(
            id=prod_id,
            category_id=cat_id,
            name=item_name,
            description=desc,
            price=float(price),
            image_url=img,
            is_veg=is_veg,
            is_active=True,
            is_available=not price_pending,
            is_popular=is_pop,
            is_recommended=is_rec,
            is_best_seller=is_best,
            price_pending=price_pending,
        )
        db.add(product)


def seed_database(db: Session):
    # 1. Seed / migrate default Admin
    existing_default_admin = db.query(Admin).filter(Admin.email == "owner@frutoshcafe.com").first()
    if existing_default_admin:
        existing_default_admin.name = "Pavitosh"
        existing_default_admin.email = "Pavitosh"
        existing_default_admin.password_hash = hash_password("frutosh@1226")
    elif not db.query(Admin).first():
        admin = Admin(
            id="ADM001",
            name="Pavitosh",
            email="Pavitosh",
            phone="9876543210",
            role="owner",
            password_hash=hash_password("frutosh@1226"),
            is_active=True,
        )
        db.add(admin)

    # 2. Seed demo Customer
    if not db.query(User).first():
        user = User(
            id="USER001",
            name="Aarav Kumar",
            phone="9876543210",
            email="customer@frutoshcafe.com",
            password_hash=hash_password("Frutosh@123"),
            addresses=[
                {
                    "id": "addr-1",
                    "label": "Home",
                    "address": "42 Anna Salai, Near City Center",
                    "landmark": "Opposite Metro Gate 2",
                }
            ],
            favorites=[],
        )
        db.add(user)

    # 3. Seed Categories & Products
    if db.query(Category).count() == 0:
        for order_idx, (cat_name, cat_desc, cat_img, items) in enumerate(MENU_DATA, start=1):
            _insert_menu_entry(db, order_idx, cat_name, cat_desc, cat_img, items)
    elif not db.query(Category).filter(Category.id == "cat-dips").first():
        for order_idx, (cat_name, cat_desc, cat_img, items) in enumerate(MENU_DATA, start=1):
            if cat_name == "Dips":
                _insert_menu_entry(db, order_idx, cat_name, cat_desc, cat_img, items)
                break

    # 4. Seed Coupons
    if db.query(Coupon).count() == 0:
        now = datetime.now(timezone.utc)
        db.add_all([
            Coupon(
                id="CPN001",
                code="FRUTOSH10",
                description="10% off on orders above ₹150",
                discount_type="percentage",
                discount_value=10.0,
                min_order_amount=150.0,
                max_discount=100.0,
                start_date=now - timedelta(days=1),
                expiry_date=now + timedelta(days=180),
                is_active=True,
            ),
            Coupon(
                id="CPN002",
                code="WELCOME50",
                description="Flat ₹50 off on orders above ₹250",
                discount_type="fixed",
                discount_value=50.0,
                min_order_amount=250.0,
                max_discount=50.0,
                start_date=now - timedelta(days=1),
                expiry_date=now + timedelta(days=180),
                is_active=True,
            ),
        ])

    # 5. Seed / migrate Shop Settings
    target_contact_defaults = {
        "tax_rate": (5.0, 0.0),
        "contact_phone": ("+91 98765 43210", "+91 80567 41226"),
        "contact_email": ("hello@frutoshcafe.com", "Frutoshcafe@gmail.com"),
        "shop_address": (
            "FRUTOSH CAFÉ, Main Boulevard, Tamil Nadu",
            "135, Lakshminagar Busstop Near, Mudichur, Chennai - 600048",
        ),
    }

    if db.query(ShopSetting).count() == 0:
        default_settings = {
            "shop_name": "FRUTOSH CAFÉ",
            "tagline": "Freshness with Personal Touch",
            "currency": "INR",
            "currency_symbol": "₹",
            "tax_rate": 0.0,
            "delivery_enabled": True,
            "delivery_charge": 30.0,
            "free_delivery_above": 300.0,
            "cod_enabled": True,
            "upi_id": "frutoshcafe@upi",
            "contact_phone": "+91 80567 41226",
            "contact_email": "Frutoshcafe@gmail.com",
            "shop_address": "135, Lakshminagar Busstop Near, Mudichur, Chennai - 600048",
            "opening_hours": "10:00 AM - 11:00 PM",
            "cancellation_policy": "Orders can be cancelled before the kitchen accepts or starts preparing.",
        }
        for k, v in default_settings.items():
            db.add(ShopSetting(key=k, value={"val": v}))
    else:
        for key, (old_val, new_val) in target_contact_defaults.items():
            row = db.query(ShopSetting).filter(ShopSetting.key == key).first()
            if not row:
                db.add(ShopSetting(key=key, value={"val": new_val}))
            elif isinstance(row.value, dict) and row.value.get("val") == old_val:
                row.value = {"val": new_val}

    db.commit()
