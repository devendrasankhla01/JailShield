from typing import Any, Dict, List
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.alert_connections: List[WebSocket] = []
        self.live_calls: Dict[str, List[WebSocket]] = {}

    async def connect_alerts(self, websocket: WebSocket):
        await websocket.accept()
        self.alert_connections.append(websocket)

    def disconnect_alerts(self, websocket: WebSocket):
        if websocket in self.alert_connections:
            self.alert_connections.remove(websocket)

    async def broadcast_alert(self, message: Dict[str, Any]):
        dead = []
        for ws in self.alert_connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_alerts(ws)

    async def connect_live(self, call_id: str, websocket: WebSocket):
        await websocket.accept()
        self.live_calls.setdefault(call_id, []).append(websocket)

    def disconnect_live(self, call_id: str, websocket: WebSocket):
        conns = self.live_calls.get(call_id, [])
        if websocket in conns:
            conns.remove(websocket)
        if not conns and call_id in self.live_calls:
            del self.live_calls[call_id]

    async def broadcast_live(self, call_id: str, message: Dict[str, Any]):
        dead = []
        for ws in self.live_calls.get(call_id, []):
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_live(call_id, ws)


ws_manager = ConnectionManager()
