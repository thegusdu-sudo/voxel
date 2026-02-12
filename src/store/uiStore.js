import { create } from 'zustand';

export const ToolTypes = {
    PLACE: 'PLACE',
    DELETE: 'DELETE',
    COLOR_PICKER: 'COLOR_PICKER'
};

const useUIStore = create((set) => ({
    activeTool: ToolTypes.PLACE,
    activeColor: '#00FFFF', // Cyan Default
    colorPalette: ['#00FFFF', '#FF00FF', '#00FF00', '#FFFF00', '#FF4500', '#8A2BE2'],
    colorIndex: 0,

    setTool: (tool) => set({ activeTool: tool }),

    cycleColor: () => set((state) => {
        const nextIndex = (state.colorIndex + 1) % state.colorPalette.length;
        return {
            colorIndex: nextIndex,
            activeColor: state.colorPalette[nextIndex]
        };
    }),

    setColor: (color) => set({ activeColor: color })
}));

export default useUIStore;
