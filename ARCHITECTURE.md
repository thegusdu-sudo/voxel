# 🏗️ VOXCEL System Architecture

## Data Flow Pipeline

```mermaid
graph TD
    A[Webcam Feed] -->|Video Frame| B[MediaPipe Hands]
    B -->|Landmarks (21 points)| C[Gesture Recognition Engine]
    
    subgraph "Interaction Logic"
    C -->|Detected State: PINCH| D[Action Dispatcher]
    C -->|Detected State: OPEN_PALM| D
    C -->|Cursor Projection (XYZ)| D
    end

    subgraph "State Management (Zustand/Redux)"
    D -->|ADD_VOXEL at (x,y,z)| E[Voxel Grid State]
    D -->|ROTATE_CAMERA| F[Camera State]
    end

    E -->|Update| G[React Three Fiber Canvas]
    F -->|Update| G
    G -->|Render| H[User Display]
```

## Module Definitions

### 1. Perception Module (`src/perception`)
- **`WebcamProvider`**: Manages video stream lifecycle.
- **`HandTracker`**: Wraps MediaPipe `Holistic` or `Hands` solution. Emits skeletal data.
- **`ZDepthEstimator`**: Heuristics to estimate 'depth' (Z-axis) based on hand scale/position to allow pushing/pulling the cursor.

### 2. Gesture Engine (`src/gestures`)
- **`SymbolDectector`**: Pure functions calculating distances between key landmarks (e.g., Thumb Tip vs Index Tip).
- **`SmoothingFilter`**: Exponential moving average to reduce cursor jitter.

### 3. Application State (`src/store`)
- **`useVoxelStore`**: Stores the sparse map of voxels `Map<String, VoxelData>`. key="x,y,z".
- **`useUIStore`**: Current selected tool (Brush, Eraser, Move), Color palette.

### 4. 3D Renderer (`src/canvas`)
- **`World.jsx`**: Main scene container.
- **`VoxelMesh.jsx`**: InstancedMesh implementation for high-performance rendering of thousands of cubes.
- **`CursorOverlay.jsx`**: Visual indicator of where the hand is pointing in 3D space.

## Technology Stack Choice
| Component | Technology | Rationale |
|-----------|------------|-----------|
| **Framework** | **React (Vite)** | Component-based, fast HMR, rich ecosystem. |
| **3D Engine** | **React Three Fiber** | Declarative Three.js, integrates perfectly with React state. |
| **CV Library** | **MediaPipe Tasks Vision** | SOTA performance in browser via WASM. Better than TensorFlow.js for hands. |
| **Styling** | **Vanilla CSS / Modules** | High performance, no dependency bloat, complete control. |
| **State** | **Zustand** | Minimalist state management for high-frequency updates (60fps loop). |

## Directory Structure Proposal
```
/src
  /assets
  /components
    /UI         # HUD, Toolbar, Video feed overlay
    /Canvas     # 3D Scene components
  /logic
    /detectors  # Geometry math for gestures
    /hooks      # useHandTracking, useKeyPress
  /store        # Zustand stores
  App.jsx
  main.jsx
```
