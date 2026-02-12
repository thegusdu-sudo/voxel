import { create } from 'zustand';

const usePerceptionStore = create((set) => ({
    landmarks: [],
    worldLandmarks: [],
    handedness: [],

    gesture: 'IDLE',
    motion: 'NONE', // New: Motion state
    handSeparation: 0,

    cursorPosition: { x: 0, y: 0 },
    isTracking: false,

    setPerceptionState: (updates) => set((state) => ({ ...state, ...updates })),

    setLandmarks: (results) => set({
        landmarks: results.landmarks,
        worldLandmarks: results.worldLandmarks,
        handedness: results.handedness
    }),
    setGesture: (gesture) => set({ gesture }),
    setMotion: (motion) => set({ motion }), // New Action
    setCursorPosition: (pos) => set({ cursorPosition: pos }),
    setHandSeparation: (distance) => set({ handSeparation: distance }),
    setIsTracking: (status) => set({ isTracking: status }),
}));

export default usePerceptionStore;
