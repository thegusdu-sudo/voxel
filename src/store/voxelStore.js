import { create } from 'zustand';

// Helper to generate key: "x,y,z"
const getKey = (x, y, z) => `${x},${y},${z}`;

const useVoxelStore = create((set, get) => ({
    voxels: {},
    version: 0,

    // History Stacks
    history: [], // Array of past states (max 50?)
    future: [],  // Array of valid future states for Redo

    addVoxel: (x, y, z, color) => set((state) => {
        const key = getKey(x, y, z);
        if (state.voxels[key]) return state;

        // Push current state to history before modifying
        const newHistory = [...state.history, state.voxels];
        if (newHistory.length > 50) newHistory.shift();

        return {
            voxels: {
                ...state.voxels,
                [key]: { x, y, z, color }
            },
            version: state.version + 1,
            history: newHistory,
            future: [] // Clear redo stack on new action
        };
    }),

    removeVoxel: (x, y, z) => set((state) => {
        const key = getKey(x, y, z);
        if (!state.voxels[key]) return state;

        // Push current state to history
        const newHistory = [...state.history, state.voxels];
        if (newHistory.length > 50) newHistory.shift();

        const newVoxels = { ...state.voxels };
        delete newVoxels[key];

        return {
            voxels: newVoxels,
            version: state.version + 1,
            history: newHistory,
            future: []
        };
    }),

    undo: () => set((state) => {
        if (state.history.length === 0) return state;

        const previousVoxels = state.history[state.history.length - 1];
        const newHistory = state.history.slice(0, -1);

        // Push current to future
        const newFuture = [state.voxels, ...state.future];

        return {
            voxels: previousVoxels,
            version: state.version + 1,
            history: newHistory,
            future: newFuture
        };
    }),

    redo: () => set((state) => {
        if (state.future.length === 0) return state;

        const nextVoxels = state.future[0];
        const newFuture = state.future.slice(1);

        // Push current to history
        const newHistory = [...state.history, state.voxels];

        return {
            voxels: nextVoxels,
            version: state.version + 1,
            history: newHistory,
            future: newFuture
        };
    }),

    resetWorld: () => set({ voxels: {}, version: 0, history: [], future: [] }),
}));

export default useVoxelStore;
