import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid, Environment, ContactShadows, Stars } from '@react-three/drei';
import VoxelMesh from './VoxelMesh';
import usePerceptionStore from '../../store/perceptionStore';
import useVoxelStore from '../../store/voxelStore';
import useUIStore, { ToolTypes } from '../../store/uiStore';
import { GESTURE_CONFIG } from '../../logic/config';
import { ActionMapper, ActionTypes } from '../../logic/ActionMapper';
import { networkManager } from '../../logic/NetworkManager';
import * as THREE from 'three';

const InteractionManager = ({ orbitRef }) => {
    const { camera, raycaster, scene } = useThree();

    // Actions - We keep these as they don't trigger often
    const { activeTool, activeColor, setTool, cycleColor } = useUIStore();
    const { addVoxel, removeVoxel } = useVoxelStore();

    // Helper Classes
    const actionMapper = useRef(new ActionMapper());
    const highlightMesh = useRef();

    const [lastActionTime, setLastActionTime] = useState(0);
    const lastCursorX = useRef(0.5);
    const lastCursorY = useRef(0.5);
    const wasZooming = useRef(false);
    const lastHandSeparation = useRef(0);
    const dragRef = useRef({ active: false, color: null, originalPos: null });

    // One-time Connection
    useEffect(() => {
        networkManager.connect();
    }, []);

    useFrame(() => {
        // PERFORMANCE OPTIMIZATION: Read High-Frequency State Directly
        const cursorPosition = usePerceptionStore.getState().cursorPosition;
        if (!cursorPosition) return;

        const gesture = usePerceptionStore.getState().gesture;
        const motion = usePerceptionStore.getState().motion;
        const now = Date.now();

        // 0. Stream Data to Backend
        networkManager.sendGestureData({
            gesture,
            motion,
            cursor: cursorPosition,
            activeTool
        });

        // 1. Map Inputs to Action Intent
        const action = actionMapper.current.map(gesture, motion);

        // 2. Execute Action Logic

        // --- GLOBAL UI ACTIONS ---
        if (now - lastActionTime > 1000) {
            if (action === ActionTypes.TOGGLE_TOOL) {
                setTool(activeTool === ToolTypes.DELETE ? ToolTypes.PLACE : ToolTypes.DELETE);
                setLastActionTime(now);
            }
            if (action === ActionTypes.CYCLE_COLOR) {
                cycleColor();
                setLastActionTime(now);
            }
            if (action === ActionTypes.UNDO) {
                useVoxelStore.getState().undo();
                setLastActionTime(now);
            }
        }

        // --- CAMERA CONTROL ---
        // --- CAMERA CONTROL ---
        if (action === ActionTypes.CAMERA_ROTATE && orbitRef.current) {
            const deltaX = cursorPosition.x - lastCursorX.current;
            const deltaY = cursorPosition.y - lastCursorY.current;
            const SENSITIVITY = 3.0;

            let changed = false;

            if (Math.abs(deltaX) > 0.002) {
                orbitRef.current.setAzimuthalAngle(orbitRef.current.getAzimuthalAngle() - deltaX * SENSITIVITY);
                changed = true;
            }
            if (Math.abs(deltaY) > 0.002) {
                // Polar angle is 0 (top) to PI (bottom). We normally look at ~PI/4
                // Pulling DOWN (positive Y input) -> Should look DOWN (Increase Polar Angle)? or UP?
                // Typically: Move mouse down -> look down (camera rotates up over the target). 
                // Or: Drag scene. 
                // Let's implement natural "Drag to Rotate": 
                // Move Hand Right -> Rotate Camera Left (Orbit Right) - Existing behavior.
                // Move Hand Down (Positive Y) -> Rotate Camera Up (Orbit Down) -> Decrease Polar Angle.

                orbitRef.current.setPolarAngle(orbitRef.current.getPolarAngle() - deltaY * SENSITIVITY);
                changed = true;
            }

            if (changed) orbitRef.current.update();

            if (highlightMesh.current) highlightMesh.current.visible = false;

            lastCursorX.current = cursorPosition.x;
            lastCursorY.current = cursorPosition.y;
            return;
        }
        lastCursorX.current = cursorPosition.x;
        lastCursorY.current = cursorPosition.y;

        // --- ZOOM CONTROL ---
        if (action === ActionTypes.ZOOM && orbitRef.current) {
            const handSeparation = usePerceptionStore.getState().handSeparation;

            if (!wasZooming.current) {
                wasZooming.current = true;
                lastHandSeparation.current = handSeparation;
            } else {
                const delta = handSeparation - lastHandSeparation.current;

                // Sensitivity: Move faster when further away
                const ZOOM_SPEED = 3.0;

                if (Math.abs(delta) > 0.002) {
                    const cam = orbitRef.current.object;
                    const target = orbitRef.current.target;

                    const offset = new THREE.Vector3().copy(cam.position).sub(target);
                    const currentDist = offset.length();

                    // Hands Apart (Positive Delta) -> Zoom In (Decrease Distance)
                    let newDist = currentDist - (delta * ZOOM_SPEED * (currentDist / 10)); // Scale speed by distance
                    newDist = Math.max(2, Math.min(newDist, 80));

                    offset.setLength(newDist);
                    cam.position.copy(target).add(offset);
                    orbitRef.current.update();
                }
                lastHandSeparation.current = handSeparation;
            }

            if (highlightMesh.current) highlightMesh.current.visible = false;
            return;
        } else {
            wasZooming.current = false;
        }


        // --- VOXEL INTERACT ---
        const ndcX = (cursorPosition.x * 2) - 1;
        const ndcY = -(cursorPosition.y * 2) + 1;
        raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);

        const voxelMesh = scene.getObjectByName('voxel-mesh');
        const voxelIntersects = voxelMesh ? raycaster.intersectObject(voxelMesh) : [];
        let hitFound = false;
        let targetPos = new THREE.Vector3();

        // 1. HANDLE DRAG END (Drop)
        if (action !== ActionTypes.DRAG && dragRef.current.active) {
            // Drop logic
            // We need the last valid targetPos. We can re-calculate it or store it.
            // Let's re-calculate ‘Outside’ intersection for the drop site.
            // Actually, we can just use the logic below, but we need to ensure we run "Place" once.

            // To be safe, let's treat "Drop" as an immediate action here if possible, 
            // OR simply let the loop continue and "Place" at the end if we have a valid target?
            // Better: Reset flag AFTER placing.

            // Re-run raycast for 'Outside' to get latest position to drop
            if (voxelIntersects.length > 0) {
                const intersect = voxelIntersects[0];
                const p = intersect.point.clone().add(intersect.face.normal.clone().multiplyScalar(0.1));
                targetPos.set(Math.round(p.x), Math.round(p.y), Math.round(p.z));
                hitFound = true;
            } else {
                // Check floor
                const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
                const target = new THREE.Vector3();
                if (raycaster.ray.intersectPlane(floorPlane, target)) {
                    targetPos.set(Math.round(target.x), 0, Math.round(target.z));
                    hitFound = true;
                }
            }

            if (hitFound && dragRef.current.color) {
                addVoxel(targetPos.x, targetPos.y, targetPos.z, dragRef.current.color);
            } else {
                // If invalid drop (sky), return to original? Or delete?
                // Let's return to original
                const orig = dragRef.current.originalPos;
                if (orig) addVoxel(orig.x, orig.y, orig.z, dragRef.current.color);
            }
            dragRef.current.active = false;
            dragRef.current.color = null;
        }

        // 2. MAIN LOGIC LOOP
        if (action === ActionTypes.DRAG && !dragRef.current.active) {
            // PICK UP (Raycast Inside)
            if (voxelIntersects.length > 0) {
                const intersect = voxelIntersects[0];
                const p = intersect.point.clone().sub(intersect.face.normal.clone().multiplyScalar(0.1));
                const pickPos = new THREE.Vector3(Math.round(p.x), Math.round(p.y), Math.round(p.z));

                // Get Color (We assume standard or retrieve from store? Store is simpler if we have coordinate)
                // We'll trust the current active color for now to simplify, OR we must read from store.
                // VoxelStore is a map.
                const key = `${pickPos.x},${pickPos.y},${pickPos.z}`;
                const storedVoxel = useVoxelStore.getState().voxels[key];

                if (storedVoxel) {
                    dragRef.current.active = true;
                    dragRef.current.color = storedVoxel.color;
                    dragRef.current.originalPos = pickPos.clone();

                    // Remove from world temporarily
                    removeVoxel(pickPos.x, pickPos.y, pickPos.z);
                }
            }
        }
        else if (dragRef.current.active) {
            // DRAGGING (Raycast Outside)
            if (voxelIntersects.length > 0) {
                const intersect = voxelIntersects[0];
                const p = intersect.point.clone().add(intersect.face.normal.clone().multiplyScalar(0.1));
                targetPos.set(Math.round(p.x), Math.round(p.y), Math.round(p.z));
                hitFound = true;
            } else {
                // Floor fallback
                const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
                const target = new THREE.Vector3();
                if (raycaster.ray.intersectPlane(floorPlane, target)) {
                    targetPos.set(Math.round(target.x), 0, Math.round(target.z));
                    hitFound = true;
                }
            }
        }
        else {
            // STANDARD HOVER (Not Dragging)
            if (voxelIntersects.length > 0) {
                const intersect = voxelIntersects[0];
                hitFound = true;

                if (activeTool === ToolTypes.DELETE) {
                    // Move INTO the block to delete it
                    const p = intersect.point.clone().sub(intersect.face.normal.clone().multiplyScalar(0.1));
                    targetPos.set(Math.round(p.x), Math.round(p.y), Math.round(p.z));
                } else {
                    // Move OUT of the block to place against it
                    const p = intersect.point.clone().add(intersect.face.normal.clone().multiplyScalar(0.1));
                    targetPos.set(Math.round(p.x), Math.round(p.y), Math.round(p.z));
                }
            } else {
                // Fallback: Ground Plane
                const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
                const target = new THREE.Vector3();
                const hitPlane = raycaster.ray.intersectPlane(floorPlane, target);

                if (hitPlane) {
                    targetPos.set(Math.round(target.x), 0, Math.round(target.z));
                    if (activeTool !== ToolTypes.DELETE) {
                        hitFound = true;
                    }
                }
            }
        }

        if (hitFound) {
            if (highlightMesh.current) {
                highlightMesh.current.position.copy(targetPos);
                highlightMesh.current.visible = true;

                if (dragRef.current.active) {
                    // Show Drag Preview
                    highlightMesh.current.material.color.set(dragRef.current.color || '#ffffff');
                    highlightMesh.current.material.opacity = 0.8;
                }
                else if (activeTool === ToolTypes.DELETE) {
                    highlightMesh.current.material.color.set('#ef4444');
                    highlightMesh.current.material.opacity = (action === ActionTypes.VOXEL_ACT) ? 0.8 : 0.4;
                } else {
                    highlightMesh.current.material.color.set(activeColor);
                    highlightMesh.current.material.opacity = (action === ActionTypes.VOXEL_ACT) ? 0.8 : 0.4;
                }
            }

            // Standard Action Trigger (Only if NOT dragging)
            if (!dragRef.current.active && action === ActionTypes.VOXEL_ACT && now - lastActionTime > GESTURE_CONFIG.actionDebounce) {
                if (activeTool === ToolTypes.PLACE) {
                    addVoxel(targetPos.x, targetPos.y, targetPos.z, activeColor);
                }
                else if (activeTool === ToolTypes.DELETE) {
                    removeVoxel(targetPos.x, targetPos.y, targetPos.z);
                }
                setLastActionTime(now);
            }
        } else {
            if (highlightMesh.current) highlightMesh.current.visible = false;
        }
    });

    return (
        <mesh ref={highlightMesh} visible={false}>
            <boxGeometry args={[1.05, 1.05, 1.05]} />
            <meshBasicMaterial color="white" wireframe={false} opacity={0.5} transparent />
        </mesh>
    );
};

const World = () => {
    const orbitRef = useRef();

    return (
        <Canvas camera={{ position: [10, 10, 10], fov: 45 }} shadows>
            <color attach="background" args={['#000000']} />
            <fog attach="fog" args={['#000000', 5, 40]} />
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 20, 10]} intensity={2.0} castShadow shadow-mapSize={[1024, 1024]} />

            <Grid
                infiniteGrid
                cellSize={1}
                sectionSize={5}
                fadeDistance={40}
                sectionColor={'#404040'}
                cellColor={'#202020'}
                position={[0, -0.01, 0]}
            />
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

            <VoxelMesh />
            <InteractionManager orbitRef={orbitRef} />

            <OrbitControls ref={orbitRef} makeDefault enableDamping dampingFactor={0.1} />
        </Canvas>
    );
};

export default World;
