export const CAMERA_CONFIG = {
    width: 1280,
    height: 720,
    targetFPS: 30
};

export const DETECTION_CONFIG = {
    numHands: 2,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5
};

export const GESTURE_CONFIG = {
    pinchThresholdOn: 0.05,
    pinchThresholdOff: 0.08,
    confidenceThreshold: 3,
    actionDebounce: 400
};

export const CURSOR_CONFIG = {
    // Active area relative to video frame (0-1)
    // Smaller area = less movement required to reach edges
    minX: 0.2,
    maxX: 0.8,
    minY: 0.2, // Keep some headroom for gestures above
    maxY: 0.8,
    smoothingAlpha: 0.15
};
