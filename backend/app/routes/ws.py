from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.websocket import ws_manager

router = APIRouter(tags=["WebSockets"])


@router.websocket("/ws/admin")
async def websocket_admin(websocket: WebSocket):
    await ws_manager.connect_admin(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_admin(websocket)


@router.websocket("/ws/customer/{customer_id}")
async def websocket_customer(websocket: WebSocket, customer_id: str):
    await ws_manager.connect_customer(customer_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_customer(customer_id, websocket)


@router.websocket("/ws/public")
async def websocket_public(websocket: WebSocket):
    await ws_manager.connect_public(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_public(websocket)
