import { useState, Suspense } from 'react'
import WebcamFeed from './components/UI/WebcamFeed'
import HandDebugOverlay from './components/UI/HandDebugOverlay'
import Cursor from './components/UI/Cursor'
import HUD from './components/UI/HUD'
import World from './components/Canvas/World'

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000000', overflow: 'hidden' }}>
      <h1 style={{ position: 'absolute', top: 20, left: 20, zIndex: 100, margin: 0, pointerEvents: 'none' }}>VOXCEL <span style={{ fontSize: '0.5em', opacity: 0.5 }}>MVP Build</span></h1>

      <Cursor />
      <HUD />

      {/* 3D Canvas */}
      <div style={{ width: '100%', height: '100%' }}>
        <Suspense fallback={<div style={{ color: 'white' }}>Loading World...</div>}>
          <World />
        </Suspense>
      </div>

      {/* Perception Layer UI */}
      <WebcamFeed />
      <HandDebugOverlay />
    </div>
  )
}

export default App
