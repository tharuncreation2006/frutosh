import os
import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.main import app


@pytest.fixture(scope="module")
def client():
    db_file = BACKEND_DIR / "frutosh_cafe.db"
    if db_file.exists():
        db_file.unlink()
    with TestClient(app) as c:
        yield c


def test_complete_customer_to_shop_workflow(client: TestClient):
    # 1. Verify seeded menu categories & products
    cats = client.get("/api/menu/categories").json()
    assert len(cats) == 13

    prods = client.get("/api/menu/products").json()
    # 65 total items minus 5 ice creams & 4 dips with price=0 = 56 active priced items
    assert len(prods) == 56

    # 2. Customer login (seeded demo customer)
    cust_login = client.post(
        "/api/auth/login",
        json={"identifier": "9876543210", "password": "Frutosh@123"},
    )
    assert cust_login.status_code == 200
    cust_token = cust_login.json()["access_token"]
    cust_headers = {"Authorization": f"Bearer {cust_token}"}

    # 3. Admin login
    adm_login = client.post(
        "/api/auth/admin/login",
        json={"user_id": "Pavitosh", "password": "frutosh@1226"},
    )
    assert adm_login.status_code == 200
    adm_token = adm_login.json()["access_token"]
    adm_headers = {"Authorization": f"Bearer {adm_token}"}

    # 4. Prevent ordering unpriced Ice Cream
    bad_order = client.post(
        "/api/orders",
        headers=cust_headers,
        json={
            "customer_name": "Aarav Kumar",
            "customer_phone": "9876543210",
            "items": [{"product_id": "prod-strawberry-ice-cream", "quantity": 1}],
            "order_type": "pickup",
            "payment_method": "UPI",
        },
    )
    assert bad_order.status_code == 400

    # 5. Place valid order (2x Veg Burger=200 + 1x Oreo Shake=80 + 1x Peri Peri Fries=90 => 370)
    order_res = client.post(
        "/api/orders",
        headers=cust_headers,
        json={
            "customer_name": "Aarav Kumar",
            "customer_phone": "9876543210",
            "items": [
                {"product_id": "prod-veg-burger", "quantity": 2},
                {"product_id": "prod-oreo-shake", "quantity": 1},
                {"product_id": "prod-peri-peri-fries", "quantity": 1},
            ],
            "order_type": "pickup",
            "payment_method": "UPI",
            "coupon_code": "FRUTOSH10",
        },
    )
    assert order_res.status_code == 200
    order = order_res.json()
    assert order["order_id"] == "FRU10001"
    assert order["subtotal"] == 370.0
    assert order["discount"] == 37.0
    assert order["order_status"] == "placed"

    # 6. Admin updates Veg Burger price from 100 -> 115; existing order keeps 100
    upd_prod = client.put(
        "/api/menu/admin/products/prod-veg-burger",
        headers=adm_headers,
        json={"price": 115},
    )
    assert upd_prod.status_code == 200
    assert upd_prod.json()["price"] == 115.0

    # Customer sees new price 115
    veg_burger = client.get("/api/menu/products/prod-veg-burger").json()
    assert veg_burger["price"] == 115.0

    # Existing order retains original price 100
    old_order = client.get(f"/api/orders/{order['order_id']}").json()
    assert old_order["items"][0]["price"] == 100.0

    # 7. Admin sets Strawberry Ice Cream price to 90 -> now visible in customer menu
    ice_upd = client.put(
        "/api/menu/admin/products/prod-strawberry-ice-cream",
        headers=adm_headers,
        json={"price": 90},
    )
    assert ice_upd.status_code == 200
    assert ice_upd.json()["is_available"] is True

    # 8. Order progression & payment verification
    for st in ["accepted", "preparing", "ready", "completed"]:
        st_res = client.put(
            f"/api/orders/admin/{order['order_id']}/status",
            headers=adm_headers,
            json={"order_status": st},
        )
        assert st_res.status_code == 200
        assert st_res.json()["order_status"] == st

    pay_res = client.post(
        "/api/payments/verify",
        headers=cust_headers,
        json={"order_id": order["order_id"], "method": "UPI", "transaction_ref": "UTR123456"},
    )
    assert pay_res.status_code == 200
    assert pay_res.json()["payment"]["status"] == "paid"

    # 9. Analytics & Reports
    ana = client.get("/api/admin/analytics", headers=adm_headers).json()
    assert ana["kpis"]["completed_orders"] == 1
    assert ana["kpis"]["total_revenue"] > 0

    xlsx = client.get("/api/admin/reports/excel", headers=adm_headers)
    assert xlsx.status_code == 200
    assert len(xlsx.content) > 100

    pdf = client.get("/api/admin/reports/pdf", headers=adm_headers)
    assert pdf.status_code == 200
    assert pdf.content[:4] == b"%PDF"
