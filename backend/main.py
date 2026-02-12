from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import json
import asyncio

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

@app.get("/")
def read_root():
    return {"status": "VOXCEL Backend Active"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Receive gesture data from client
            data = await websocket.receive_text()
            
            # Use this hook to process gesture data on the server if needed
            # For now, we mainly act as a relay/stream
            # gesture_packet = json.loads(data)
            
            # Broadcast to any subscribers (e.g. other clients or a renderer)
            # await manager.broadcast(f"Gesture Update: {data}")
            
            # Echo back for latency check
            await websocket.send_text(json.dumps({"type": "ACK", "payload": "Received"}))
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
