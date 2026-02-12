# VOXCEL: Gesture-Based 3D Voxel Editor

## 📌 Overview
**VOXCEL** is a democratized, web-based 3D creation tool that allows users to build in 3D using natural hand gestures. By leveraging **MediaPipe** for real-time hand tracking and **Three.js** for rendering, it eliminates the need for expensive VR controllers.

## 🚀 Features
*   **Controller-Free**: Use your bare hands to interact.
*   **Real-Time Tracking**: 30+ FPS hand skeleton detection on standard webcams.
*   **Gesture Recognition**: Smart detection of Pinches, Points, Fist, and more.
*   **Full Voxel Engine**: Build, Delete, and Color blocks in 3D space.
*   **Dynamic HUD**: Real-time feedback on selected tools and gestures.

## 🎮 Controls (Right Hand)

| Gesture | Action | Context |
| :--- | :--- | :--- |
| **Point** (Index Finger) | **Move Cursor** | Navigates the 3D crosshair. |
| **Pinch** (Index + Thumb) | **Execute Action** | Places block or Deletes block (based on Tool). |
| **Two Fingers** (Victory) | **Toggle Tool** | Switches between `PLACE` and `DELETE` mode. |
| **Thumb Up** | **Next Color** | Cycles through the color palette. |
| **Palm** (Open Hand) | **Rotate Camera** | Move hand left/right to rotate the view. |

## 🛠️ Tech Stack
*   **Frontend**: React, Vite
*   **3D Engine**: React Three Fiber (Three.js)
*   **Computer Vision**: MediaPipe Tasks Vision (WASM)
*   **State Management**: Zustand
*   **Styling**: Inline / CSS Modules

## ⚙️ Development

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
2.  **Run Locally**:
    ```bash
    npm run dev
    ```
3.  **Open Browser**:
    Navigate to `http://localhost:5173`.
    *Ensure you grant webcam permissions.*

## 📂 Architecture
*   `src/perception`: Webcam & MediaPipe Integration.
*   `src/gestures`: Gesture Recognition Engine (Rules & Hysteresis).
*   `src/components/Canvas`: 3D World, Voxel Engine, Interaction Manager.
*   `src/components/UI`: HUD, Webcam Feed, Debug Overlay.
*   `src/store`: State logic for Voxels, UI, and Perception.

## 🔮 Future Roadmap
*   Save/Load World functionality.
*    Multiplayer collaboration.
*   "Grab" gesture to pan/zoom freely.