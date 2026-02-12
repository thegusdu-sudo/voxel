export class NetworkManager {
    constructor(url = 'ws://localhost:8000/ws') {
        this.url = url;
        this.socket = null;
        this.isConnected = false;
        this.lastSendTime = 0;
        this.THROTTLE_MS = 33; // ~30 FPS
    }

    connect() {
        try {
            this.socket = new WebSocket(this.url);

            this.socket.onopen = () => {
                console.log('🔌 Connected to VOXCEL Backend');
                this.isConnected = true;
            };

            this.socket.onclose = () => {
                console.log('❌ Disconnected from Backend');
                this.isConnected = false;
                // Simple reconnect logic could go here
            };

            this.socket.onerror = (err) => {
                console.error('Socket Error:', err);
            };

            this.socket.onmessage = (event) => {
                // Handle incoming actions if server controls us
                // const msg = JSON.parse(event.data);
            };

        } catch (e) {
            console.error('Connection Failed', e);
        }
    }

    sendGestureData(data) {
        if (!this.isConnected || !this.socket) return;

        const now = Date.now();
        if (now - this.lastSendTime > this.THROTTLE_MS) {
            // Compress/Optimize packet
            const packet = {
                t: now,
                g: data.gesture,      // Gesture
                m: data.motion,       // Motion
                c: [                  // Cursor (Fixed precision)
                    parseFloat(data.cursor.x.toFixed(3)),
                    parseFloat(data.cursor.y.toFixed(3))
                ],
                a: data.activeTool    // Active Tool
            };

            this.socket.send(JSON.stringify(packet));
            this.lastSendTime = now;
        }
    }
}

export const networkManager = new NetworkManager();
