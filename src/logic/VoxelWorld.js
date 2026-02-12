export class VoxelWorld {
    constructor() {
        this.chunkSize = 16;
        this.chunks = new Map(); // "x,z" -> Map("x,y,z" -> Voxel)
    }

    computeChunkId(x, y, z) {
        const cx = Math.floor(x / this.chunkSize);
        const cz = Math.floor(z / this.chunkSize);
        return `${cx},${cz}`;
    }

    addVoxel(x, y, z, color) {
        const chunkId = this.computeChunkId(x, y, z);
        let chunk = this.chunks.get(chunkId);

        if (!chunk) {
            chunk = new Map();
            this.chunks.set(chunkId, chunk);
        }

        const voxelKey = `${x},${y},${z}`;
        chunk.set(voxelKey, { x, y, z, color });
    }

    removeVoxel(x, y, z) {
        const chunkId = this.computeChunkId(x, y, z);
        const chunk = this.chunks.get(chunkId);

        if (chunk) {
            const voxelKey = `${x},${y},${z}`;
            chunk.delete(voxelKey);
            if (chunk.size === 0) {
                this.chunks.delete(chunkId);
            }
        }
    }

    getVoxel(x, y, z) {
        const chunkId = this.computeChunkId(x, y, z);
        const chunk = this.chunks.get(chunkId);
        if (!chunk) return null;
        return chunk.get(`${x},${y},${z}`);
    }

    getAllVoxels() {
        const all = [];
        for (const [chunkId, chunk] of this.chunks) {
            for (const [voxelKey, voxel] of chunk) {
                all.push(voxel);
            }
        }
        return all;
    }
}
