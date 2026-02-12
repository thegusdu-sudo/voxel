export const ActionTypes = {
    TOGGLE_TOOL: 'TOGGLE_TOOL',
    CYCLE_COLOR: 'CYCLE_COLOR',
    CAMERA_ROTATE: 'CAMERA_ROTATE',
    VOXEL_ACT: 'VOXEL_ACT',
    UNDO: 'UNDO',   // New
    ZOOM: 'ZOOM',
    DRAG: 'DRAG',
    NONE: 'NONE'
};

export const MAPPING_CONFIG = {
    GLOBAL: {
        'TWO_FINGER': ActionTypes.TOGGLE_TOOL,
        'THUMB_UP': ActionTypes.CYCLE_COLOR,
        'THUMB_DOWN': ActionTypes.UNDO // New mapping
    },
    NAVIGATION: {
        'PALM': ActionTypes.CAMERA_ROTATE,
        'TWO_HAND_ZOOM': ActionTypes.ZOOM
    },
    INTERACTION: {
        'PINCH': ActionTypes.VOXEL_ACT,
        'FIST': ActionTypes.DRAG
    }
};

export class ActionMapper {
    constructor() {
    }

    map(gesture, motion) {
        if (MAPPING_CONFIG.NAVIGATION[gesture]) {
            return MAPPING_CONFIG.NAVIGATION[gesture];
        }
        if (MAPPING_CONFIG.GLOBAL[gesture]) {
            return MAPPING_CONFIG.GLOBAL[gesture];
        }
        if (MAPPING_CONFIG.INTERACTION[gesture]) {
            return MAPPING_CONFIG.INTERACTION[gesture];
        }

        return ActionTypes.NONE;
    }
}
