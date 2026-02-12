export const MotionTypes = {
    NONE: 'NONE',
    SWIPE_LEFT: 'SWIPE_LEFT',
    SWIPE_RIGHT: 'SWIPE_RIGHT',
    SWIPE_UP: 'SWIPE_UP',
    SWIPE_DOWN: 'SWIPE_DOWN',
    ZOOM_IN: 'ZOOM_IN',    // Two hands moving apart
    ZOOM_OUT: 'ZOOM_OUT'   // Two hands moving together
};

export class MotionDetector {
    constructor() {
        this.history = [];
        this.MAX_HISTORY = 10; // Frames to track
        this.SWIPE_THRESHOLD = 0.05; // Distance per frame? Or total?
        this.minSwipeVelocity = 0.02; // Normalized coord per frame

        // Two hand state
        this.prevPinchDistance = null;
    }

    update(landmarks) {
        // Landmarks is array of hands
        if (!landmarks || landmarks.length === 0) {
            this.history = [];
            return MotionTypes.NONE;
        }

        // 1. Two Hand Logic (Zoom)
        if (landmarks.length === 2) {
            const h1 = landmarks[0][9]; // Middle finger knuckle (Hand Center approx)
            const h2 = landmarks[1][9];

            const dist = this.getDistance(h1, h2);

            let motion = MotionTypes.NONE;

            if (this.prevPinchDistance !== null) {
                const delta = dist - this.prevPinchDistance;
                if (delta > 0.02) motion = MotionTypes.ZOOM_IN;
                else if (delta < -0.02) motion = MotionTypes.ZOOM_OUT;
            }

            this.prevPinchDistance = dist;
            return motion; // Priority to two-hand gestures
        } else {
            this.prevPinchDistance = null;
        }

        // 2. Single Hand logic (Swipes)
        // Use Index Tip (8) or Wrist (0)
        const point = landmarks[0][8]; // Index Tip

        this.history.push({ x: point.x, y: point.y, time: Date.now() });
        if (this.history.length > this.MAX_HISTORY) this.history.shift();

        if (this.history.length < 5) return MotionTypes.NONE;

        // Calculate velocity over last few frames
        const start = this.history[0];
        const end = this.history[this.history.length - 1];

        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const dt = end.time - start.time;

        // Raw distance check
        if (Math.abs(dx) > this.SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
            // Horizontal
            // Note: Mirroring affect?
            // If x increases -> Right?
            // Camera is mirrored. Real user moves Right -> Image X decreases (if mirrored).
            // But we usually un-mirror in logic or UI.
            // Input MediaPipe: x 0(left) -> 1(right).
            // If mirrored display: x=1 is Left side of screen.

            // Let's stick to raw coordinates:
            // dx > 0 means moving towards X=1.
            if (dx > 0) return MotionTypes.SWIPE_LEFT; // Raw X increasing
            else return MotionTypes.SWIPE_RIGHT;
        }

        if (Math.abs(dy) > this.SWIPE_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
            // Vertical
            // y increases downwards
            if (dy > 0) return MotionTypes.SWIPE_DOWN;
            else return MotionTypes.SWIPE_UP;
        }

        return MotionTypes.NONE;
    }

    getDistance(p1, p2) {
        return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    }
}
