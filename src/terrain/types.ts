export const CHUNK_WIDTH = 64
export const CHUNK_DEPTH = 64
export const CHUNK_HEIGHT = 32
export const SEA_LEVEL = 10

export const BlockType = {
    Air: 0,
    Grass: 1,
    Dirt: 2,
    Stone: 3,
    Wood: 4,
    Leaves: 5,
} as const

export type BlockType = (typeof BlockType)[keyof typeof BlockType]

export function blockIndex(x: number, y: number, z: number): number {
    return x + z * CHUNK_WIDTH + y * CHUNK_WIDTH * CHUNK_DEPTH
}

export interface ChunkData {
    blocks: Uint8Array
    heightMap: Uint8Array
}

export function getBlock(chunk: ChunkData, x: number, y: number, z: number): BlockType {
    if (x < 0 || x >= CHUNK_WIDTH || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_DEPTH) {
        return BlockType.Air
    }
    return chunk.blocks[blockIndex(x, y, z)] as BlockType
}
