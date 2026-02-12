import React, { useEffect, useRef, useState } from 'react';
import usePerceptionStore from '../../store/perceptionStore';
import useUIStore, { ToolTypes } from '../../store/uiStore';

const HUD = () => {
    const gesture = usePerceptionStore((state) => state.gesture);
    const activeTool = useUIStore((state) => state.activeTool);
    const activeColor = useUIStore((state) => state.activeColor);

    // Visual styles
    const containerStyle = {
        position: 'absolute',
        top: 20,
        right: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        alignItems: 'flex-end',
        pointerEvents: 'none', // Pass through to canvas
        zIndex: 50
    };

    const cardStyle = {
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(10px)',
        padding: '12px 16px',
        borderRadius: '12px',
        color: 'white',
        border: '1px solid rgba(255,255,255,0.1)',
        fontFamily: 'Inter, sans-serif',
        minWidth: '140px'
    };

    const labelStyle = {
        fontSize: '0.8rem',
        opacity: 0.7,
        marginBottom: '4px',
        textTransform: 'uppercase',
        letterSpacing: '1px'
    };

    const valueStyle = {
        fontSize: '1.2rem',
        fontWeight: 'bold',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
    };

    return (
        <div style={containerStyle}>
            {/* Gesture Status */}
            <div style={cardStyle}>
                <div style={labelStyle}>Gesture</div>
                <div style={{ ...valueStyle, color: gesture === 'PINCH' ? '#fde047' : 'white' }}>
                    {gesture}
                </div>
            </div>

            {/* Active Tool */}
            <div style={cardStyle}>
                <div style={labelStyle}>Tool</div>
                <div style={{ ...valueStyle, color: activeTool === ToolTypes.DELETE ? '#ef4444' : '#60a5fa' }}>
                    {activeTool}
                </div>
            </div>

            {/* Active Color */}
            <div style={cardStyle}>
                <div style={labelStyle}>Color</div>
                <div style={valueStyle}>
                    <div style={{
                        width: '20px',
                        height: '20px',
                        backgroundColor: activeColor,
                        borderRadius: '4px',
                        border: '2px solid white'
                    }} />
                    {activeColor}
                </div>
            </div>

            {/* Instructions */}
            <div style={{ ...cardStyle, fontSize: '0.8rem', opacity: 0.8, marginTop: '10px' }}>
                <div style={{ marginBottom: '4px' }}>✌️ <b>Two Fingers</b>: Toggle Delete</div>
                <div style={{ marginBottom: '4px' }}>👍 <b>Thumb Up</b>: Next Color</div>
                <div>🤏 <b>Pinch</b>: Action</div>
                <div style={{ marginTop: '4px' }}>👎 <b>Thumb Down</b>: Undo</div>
            </div>
        </div>
    );
};

export default HUD;
