import { GESTURE_CONFIG } from '../logic/config';

export const GestureTypes = {
    IDLE: 'IDLE',
    POINT: 'POINT',      // Index open
    PINCH: 'PINCH',      // Index + Thumb pinch
    TWO_FINGER: 'TWO_FINGER', // Index + Middle open (Victory/Peace)
    THREE_FINGER: 'THREE_FINGER', // Index + Middle + Ring open
    PALM: 'PALM',        // All open
    FIST: 'FIST',        // All closed
    THUMB_UP: 'THUMB_UP',
    THUMB_DOWN: 'THUMB_DOWN'
};

export class GestureRecognizer {
    constructor() {
        // Hysteresis config from centralized logic
        this.pinchThresholdOn = GESTURE_CONFIG.pinchThresholdOn;
        this.pinchThresholdOff = GESTURE_CONFIG.pinchThresholdOff;

        this.currentGesture = GestureTypes.IDLE;

        // Stability / Debounce
        this.pendingGesture = GestureTypes.IDLE;
        this.framesInPendingState = 0;
        this.CONFIDENCE_THRESHOLD = GESTURE_CONFIG.confidenceThreshold;
    }

    recognize(hand) {
        if (!hand) return GestureTypes.IDLE;

        const fingers = {
            thumb: false,
            index: this.isFingerExtended(hand, 8),
            middle: this.isFingerExtended(hand, 12),
            ring: this.isFingerExtended(hand, 16),
            pinky: this.isFingerExtended(hand, 20)
        };

        fingers.thumb = this.isThumbOpen(hand);

        // 1. PINCH DETECTION (High Priority)
        const thumbTip = hand[4];
        const indexTip = hand[8];
        const pinchDist = this.getDistance(thumbTip, indexTip);

        // Hysteresis for Pinch vs Point
        // We use current *Stable* gesture for hysteresis reference
        let isPinching = false;
        if (this.currentGesture === GestureTypes.PINCH) {
            if (pinchDist < this.pinchThresholdOff) isPinching = true;
        } else {
            if (pinchDist < this.pinchThresholdOn) isPinching = true;
        }

        let detected = GestureTypes.IDLE;

        // --- Logic Tree ---

        if (!fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
            // All Main Fingers Closed -> Check Thumb
            if (fingers.thumb) {
                const tipY = hand[4].y;
                const ipY = hand[3].y;

                // Y increases downwards
                if (tipY < ipY) detected = GestureTypes.THUMB_UP;
                else detected = GestureTypes.THUMB_DOWN;
            } else {
                detected = GestureTypes.FIST;
            }
        }
        else if (isPinching) {
            detected = GestureTypes.PINCH;
        }
        else if (fingers.index && fingers.middle && fingers.ring && fingers.pinky) {
            detected = GestureTypes.PALM;
        }
        else if (fingers.index && fingers.middle && fingers.ring) {
            detected = GestureTypes.THREE_FINGER;
        }
        else if (fingers.index && fingers.middle) {
            detected = GestureTypes.TWO_FINGER;
        }
        else if (fingers.index) {
            detected = GestureTypes.POINT;
        }
        else {
            detected = GestureTypes.IDLE;
        }

        // --- STABILITY FILTER ---
        if (detected === this.pendingGesture) {
            this.framesInPendingState++;
        } else {
            this.pendingGesture = detected;
            this.framesInPendingState = 0;
        }

        if (this.framesInPendingState >= this.CONFIDENCE_THRESHOLD) {
            this.currentGesture = this.pendingGesture;
        }

        return this.currentGesture;
    }

    getDistance(p1, p2) {
        return Math.sqrt(
            Math.pow(p1.x - p2.x, 2) +
            Math.pow(p1.y - p2.y, 2) +
            Math.pow(p1.z - p2.z, 2)
        );
    }

    isFingerExtended(hand, tipIdx) {
        const tip = hand[tipIdx];
        const pip = hand[tipIdx - 2];
        const wrist = hand[0];

        return this.getDistance(wrist, tip) > this.getDistance(wrist, pip);
    }

    isThumbOpen(hand) {
        const thumbTip = hand[4];
        const pinkyMCP = hand[17];
        const dist = this.getDistance(thumbTip, pinkyMCP);
        const refSize = this.getDistance(hand[0], hand[9]);

        return dist > (refSize * 0.5);
    }
}
