import React, { useEffect, useRef, useState } from 'react';
import { createHandLandmarker, getHandLandmarker } from '../../perception/handDetection';
import usePerceptionStore from '../../store/perceptionStore';
import { GestureRecognizer } from '../../gestures/GestureRecognizer';
import { MotionDetector } from '../../gestures/MotionDetector';
import { Vec3Smoothing } from '../../logic/math/SmoothingFilter';
import { CAMERA_CONFIG, CURSOR_CONFIG } from '../../logic/config';

const WebcamFeed = () => {
    const videoRef = useRef(null);
    const [isCameraReady, setIsCameraReady] = useState(false);

    // Store Actions
    // Store Actions - Select individually to avoid useSyncExternalStore infinite loop
    const setLandmarks = usePerceptionStore((state) => state.setLandmarks);
    const setGesture = usePerceptionStore((state) => state.setGesture);
    const setMotion = usePerceptionStore((state) => state.setMotion);
    const setCursorPosition = usePerceptionStore((state) => state.setCursorPosition);
    const setHandSeparation = usePerceptionStore((state) => state.setHandSeparation);

    const requestRef = useRef();

    // Logic Instances
    const gestureRecognizerRef = useRef(new GestureRecognizer());
    const motionDetectorRef = useRef(new MotionDetector());
    const cursorFilterRef = useRef(new Vec3Smoothing(CURSOR_CONFIG.smoothingAlpha));

    // Helper: Map range
    const mapRange = (value, inMin, inMax, outMin, outMax) => {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    };

    useEffect(() => {
        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: CAMERA_CONFIG.width },
                        height: { ideal: CAMERA_CONFIG.height },
                        frameRate: { ideal: CAMERA_CONFIG.targetFPS },
                        facingMode: 'user'
                    }
                });

                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.addEventListener("loadeddata", () => {
                        setIsCameraReady(true);
                        predictWebcam();
                    });
                }
            } catch (err) {
                console.error("Error accessing webcam:", err);
            }
        };

        const initLandmarker = async () => {
            await createHandLandmarker();
            startCamera();
        }

        initLandmarker();

        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
            if (videoRef.current && videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const predictWebcam = async () => {
        const landmarker = getHandLandmarker();
        if (landmarker && videoRef.current && videoRef.current.videoWidth > 0) {
            let startTimeMs = performance.now();
            const results = landmarker.detectForVideo(videoRef.current, startTimeMs);

            if (results.landmarks && results.landmarks.length > 0) {
                setLandmarks(results);

                // 1. Motion Detection
                const motion = motionDetectorRef.current.update(results.landmarks);
                setMotion(motion);

                // Select active hand (Prefer Right)
                let activeHandIndex = 0;
                if (results.handedness) {
                    const rightHandIdx = results.handedness.findIndex(h => h[0].categoryName === 'Right');
                    if (rightHandIdx !== -1) {
                        activeHandIndex = rightHandIdx;
                    }
                }

                const hand = results.landmarks[activeHandIndex];

                // MULTI-HAND ZOOM CHECK
                if (results.landmarks.length >= 2) {
                    setGesture('TWO_HAND_ZOOM');

                    // Calculate distance between wrists (Index 0)
                    const h1 = results.landmarks[0][0];
                    const h2 = results.landmarks[1][0];
                    // Using hypot for 2D distance (ignoring Z for simplicity as X/Y are most reliable)
                    const dist = Math.hypot(h1.x - h2.x, h1.y - h2.y);
                    setHandSeparation(dist);
                } else {
                    // 2. Gesture Recognition (Single Hand)
                    const gesture = gestureRecognizerRef.current.recognize(hand);
                    setGesture(gesture);
                }

                // 3. Coordinate Transformation (Phase 7)
                const indexTip = hand[8];

                // Mirror X first: Input is 0 (left) -> 1 (right)
                // If user moves Right (their right), input X decreases (if mirror).
                // Or if unmirrored... 
                // Let's assume standard selfie mirror:
                // Landmarks X=0 is Left of image (User's Right in mirror).
                // Screen X=0 is Left. 
                // We want User Right -> Screen Right.
                // So we flip X.

                let cx = 1 - indexTip.x;
                let cy = indexTip.y;

                // Map from Active Region to Full Screen (0-1)
                // Clamp first
                cx = Math.max(CURSOR_CONFIG.minX, Math.min(cx, CURSOR_CONFIG.maxX));
                cy = Math.max(CURSOR_CONFIG.minY, Math.min(cy, CURSOR_CONFIG.maxY));

                // Remap
                const screenX = mapRange(cx, CURSOR_CONFIG.minX, CURSOR_CONFIG.maxX, 0, 1);
                const screenY = mapRange(cy, CURSOR_CONFIG.minY, CURSOR_CONFIG.maxY, 0, 1);

                const rawCursor = { x: screenX, y: screenY, z: 0 };

                const smoothedCursor = cursorFilterRef.current.filter(rawCursor);
                setCursorPosition(smoothedCursor);

            } else {
                setGesture('IDLE');
                setMotion('NONE');
                motionDetectorRef.current.update([]);
            }
        }
        requestRef.current = requestAnimationFrame(predictWebcam);
    };

    return (
        <div style={{ position: 'absolute', bottom: 20, right: 20, zIndex: 10, borderRadius: '12px', overflow: 'hidden', border: '2px solid rgba(255,255,255,0.2)' }}>
            <video
                ref={videoRef}
                autoPlay
                playsInline
                style={{ width: '320px', height: '180px', transform: 'scaleX(-1)', objectFit: 'cover' }}
            />
            {!isCameraReady && <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'black', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>Allocating Eyes...</div>}

            {/* Visual Guide for Active Region (Optional Debug) */}
            {isCameraReady && (
                <div style={{
                    position: 'absolute',
                    top: `${CURSOR_CONFIG.minY * 100}%`,
                    left: `${(1 - CURSOR_CONFIG.maxX) * 100}%`, // Mirrored logic
                    width: `${(CURSOR_CONFIG.maxX - CURSOR_CONFIG.minX) * 100}%`,
                    height: `${(CURSOR_CONFIG.maxY - CURSOR_CONFIG.minY) * 100}%`,
                    border: '1px dashed rgba(0, 255, 255, 0.3)',
                    pointerEvents: 'none'
                }} />
            )}
        </div>
    );
};

export default WebcamFeed;
