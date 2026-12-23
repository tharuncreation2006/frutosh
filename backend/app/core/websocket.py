from typing import Dict, List
from fastapi import WebSocket


class ConnectionManager:
    """Manages WebSocket connections for admins, customers, and public menu subscribers."""

    def __init__(self):
        self.admin_connections: List[WebSocket] = []
        self.customer_connections: Dict[str, List[WebSocket]] = {}
        self.public_connections: List[WebSocket] = []

    async def connect_admin(self, websocket: WebSocket):
        await websocket.accept()
        self.admin_connections.append(websocket)

    def disconnect_admin(self, websocket: WebSocket):
        if websocket in self.admin_connections:
            self.admin_connections.remove(websocket)

    async def connect_customer(self, customer_id: str, websocket: WebSocket):
        await websocket.accept()
        self.customer_connections.setdefault(customer_id, []).append(websocket)

    def disconnect_customer(self, customer_id: str, websocket: WebSocket):
        conns = self.customer_connections.get(customer_id, [])
        if websocket in conns:
            conns.remove(websocket)

    async def connect_public(self, websocket: WebSocket):
        await websocket.accept()
        self.public_connections.append(websocket)

    def disconnect_public(self, websocket: WebSocket):
        if websocket in self.public_connections:
            self.public_connections.remove(websocket)

    async def broadcast_admin(self, message: dict):
        dead = []
        for ws in self.admin_connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_admin(ws)

    async def send_to_customer(self, customer_id: str, message: dict):
        dead = []
        for ws in self.customer_connections.get(customer_id, []):
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_customer(customer_id, ws)

    async def broadcast_public(self, message: dict):
        dead = []
        for ws in self.public_connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_public(ws)


ws_manager = ConnectionManager()
