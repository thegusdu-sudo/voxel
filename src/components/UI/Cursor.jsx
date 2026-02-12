import React from 'react';
import usePerceptionStore from '../../store/perceptionStore';

const Cursor = () => {
    const cursorPosition = usePerceptionStore((state) => state.cursorPosition);
    const gesture = usePerceptionStore((state) => state.gesture);

    if (!cursorPosition) return null;

    const style = {
        position: 'absolute',
        top: 0,
        left: 0,
        transform: `translate3d(${cursorPosition.x * window.innerWidth}px, ${cursorPosition.y * window.innerHeight}px, 0)`,
        pointerEvents: 'none',
        zIndex: 9999,
        transition: 'transform 0.05s linear' // Slight smoothing
    };

    const isPinch = gesture === 'PINCH';

    return (
        <div style={style}>
            {/* Crosshair */}
            <div style={{
                position: 'relative',
                left: '-15px',
                top: '-15px',
                width: '30px',
                height: '30px'
            }}>
                <svg width="30" height="30" viewBox="0 0 30 30">
                    <circle cx="15" cy="15" r="12"
                        stroke={isPinch ? "yellow" : "cyan"}
                        strokeWidth="2"
                        fill={isPinch ? "rgba(255,255,0,0.3)" : "none"}
                    />
                    <line x1="15" y1="0" x2="15" y2="30" stroke={isPinch ? "yellow" : "cyan"} strokeWidth="2" />
                    <line x1="0" y1="15" x2="30" y2="15" stroke={isPinch ? "yellow" : "cyan"} strokeWidth="2" />
                </svg>
            </div>
        </div>
    );
};

export default Cursor;
