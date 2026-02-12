import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { InstancedMesh, Object3D, Color } from 'three';
import useVoxelStore from '../../store/voxelStore';

const VoxelMesh = () => {
    // Subscriber: Only re-render when 'version' changes
    const voxels = useVoxelStore((state) => state.voxels);
    const version = useVoxelStore((state) => state.version);

    const meshRef = useRef();
    const dummy = useMemo(() => new Object3D(), []);

    // Memoize the voxel list from the dictionary
    const voxelList = useMemo(() => Object.values(voxels), [voxels]);
    const count = voxelList.length;

    useLayoutEffect(() => {
        if (!meshRef.current) return;

        // Update Instance Matrix only when data changes
        voxelList.forEach((voxel, i) => {
            dummy.position.set(voxel.x, voxel.y, voxel.z);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
            meshRef.current.setColorAt(i, new Color(voxel.color));
        });

        meshRef.current.instanceMatrix.needsUpdate = true;
        if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;

        // FIX: Ensure Raycaster doesn't cull distant voxels
        if (meshRef.current.geometry.boundingSphere) {
            meshRef.current.geometry.boundingSphere.radius = Infinity;
        }

    }, [voxelList, version]); // Dependency: Data Change

    return (
        <instancedMesh ref={meshRef} name="voxel-mesh" args={[null, null, 10000]} count={count} castShadow receiveShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial roughness={0.2} metalness={0.1} />
        </instancedMesh>
    );
};

export default VoxelMesh;
