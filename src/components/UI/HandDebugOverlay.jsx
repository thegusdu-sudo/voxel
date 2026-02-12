import React, { useRef, useEffect } from 'react';
import usePerceptionStore from '../../store/perceptionStore';

const HandDebugOverlay = () => {
    const canvasRef = useRef(null);
    const requestRef = useRef();

    // FPS Tracking
    const frameCount = useRef(0);
    const lastTime = useRef(performance.now());
    const fpsValue = useRef(0);

    const animate = () => {
        const now = performance.now();
        frameCount.current++;
        if (now - lastTime.current >= 1000) {
            fpsValue.current = Math.round((frameCount.current * 1000) / (now - lastTime.current));
            frameCount.current = 0;
            lastTime.current = now;
        }

        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Access store state directly
            const { landmarks, handedness, gesture, motion, cursorPosition } = usePerceptionStore.getState();

            // Draw Landmarks
            if (landmarks && landmarks.length > 0) {
                ctx.save();
                ctx.scale(-1, 1);
                ctx.translate(-canvas.width, 0);

                const connections = [
                    [0, 1], [1, 2], [2, 3], [3, 4],
                    [0, 5], [5, 6], [6, 7], [7, 8],
                    [0, 9], [9, 10], [10, 11], [11, 12],
                    [0, 13], [13, 14], [14, 15], [15, 16],
                    [0, 17], [17, 18], [18, 19], [19, 20]
                ];

                landmarks.forEach((hand, index) => {
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = '#00FF00';
                    ctx.beginPath();
                    for (const [start, end] of connections) {
                        const p1 = hand[start];
                        const p2 = hand[end];
                        ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
                        ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height);
                    }
                    ctx.stroke();

                    ctx.fillStyle = '#FF0000';
                    for (const point of hand) {
                        ctx.beginPath();
                        ctx.arc(point.x * canvas.width, point.y * canvas.height, 3, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                });
                ctx.restore();

                // Labels
                landmarks.forEach((hand, index) => {
                    if (handedness && handedness[index] && handedness[index][0]) {
                        const label = handedness[index][0].categoryName;
                        const screenX = (1 - hand[0].x) * canvas.width;
                        const screenY = hand[0].y * canvas.height;
                        ctx.font = '12px Inter';
                        ctx.fillStyle = 'yellow';
                        ctx.fillText(label, screenX, screenY - 10);
                    }
                });
            }

            // Draw HUD Info
            ctx.save();
            ctx.font = 'bold 16px monospace';
            ctx.fillStyle = '#00FF00';
            ctx.shadowColor = 'black';
            ctx.shadowBlur = 4;
            ctx.fillText(`Gesture: ${gesture}`, 10, 20);

            if (motion !== 'NONE') {
                ctx.fillStyle = 'cyan';
                ctx.fillText(`Motion: ${motion}`, 10, 40);
            }

            ctx.fillStyle = '#00FF00';
            ctx.fillText(`FPS: ${fpsValue.current}`, 10, motion !== 'NONE' ? 60 : 40);

            if (landmarks && landmarks.length > 0) {
                const z = (landmarks[0][8].z * 100).toFixed(1);
                ctx.fillText(`Z: ${z}`, 10, motion !== 'NONE' ? 80 : 60);
            }

            if (cursorPosition) {
                ctx.beginPath();
                ctx.arc(cursorPosition.x * canvas.width, cursorPosition.y * canvas.height, 5, 0, 2 * Math.PI);
                ctx.strokeStyle = 'cyan';
                ctx.stroke();
            }
            ctx.restore();
        }

        requestRef.current = requestAnimationFrame(animate);
    };

    useEffect(() => {
        requestRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(requestRef.current);
    }, []);

    return (
        <canvas
            ref={canvasRef}
            width={320}
            height={180}
            style={{
                position: 'absolute',
                bottom: 20,
                right: 20,
                zIndex: 11,
                pointerEvents: 'none',
                borderRadius: '12px'
            }}
        />
    );
};

export default HandDebugOverlay;
