// Editing the chunk: place a block, break a block, and find which block you
// are aiming at. Pure data — no three.js, same as the meshers. Callers pass
// plain numbers and get plain numbers back.
import { BlockType, blockIndex, getBlock, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_WIDTH, type ChunkData } from './types'

// How far you can reach, in blocks.
export const REACH = 6
// Ray marching step. Small enough that a 1-block cube is never skipped, large
// enough that a full-reach ray is a few hundred samples.
const STEP = 0.02

export interface BlockHit {
    // The solid block you're aiming at — what a break removes.
    x: number
    y: number
    z: number
    // The empty cell just before it along the ray — where a place goes.
    placeX: number
    placeY: number
    placeZ: number
}

// March a ray from (ox, oy, oz) along (dx, dy, dz) until it enters a solid
// block. Returns that block plus the last empty cell before it, which is the
// face you're looking at expressed as a cell rather than a normal.
export function raycastBlock(
    chunk: ChunkData,
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
): BlockHit | null {
    let prevX = Math.floor(ox)
    let prevY = Math.floor(oy)
    let prevZ = Math.floor(oz)

    for (let t = 0; t <= REACH; t += STEP) {
        const x = Math.floor(ox + dx * t)
        const y = Math.floor(oy + dy * t)
        const z = Math.floor(oz + dz * t)
        if (x === prevX && y === prevY && z === prevZ) continue

        if (getBlock(chunk, x, y, z) !== BlockType.Air) {
            return { x, y, z, placeX: prevX, placeY: prevY, placeZ: prevZ }
        }
        prevX = x
        prevY = y
        prevZ = z
    }
    return null
}

// Write a block and keep heightMap in step with it. heightMap is what
// surfaceHeight reads, so skipping this leaves you standing on air after
// breaking the ground under your feet. Returns false if nothing changed.
export function setBlock(chunk: ChunkData, x: number, y: number, z: number, type: BlockType): boolean {
    if (x < 0 || x >= CHUNK_WIDTH || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_DEPTH) return false
    const i = blockIndex(x, y, z)
    if (chunk.blocks[i] === type) return false

    chunk.blocks[i] = type
    chunk.heightMap[x + z * CHUNK_WIDTH] = topSolid(chunk, x, z)
    return true
}

// Highest y in the column holding a solid block. An empty column answers 0,
// matching what generation produces for bedrock-less terrain.
function topSolid(chunk: ChunkData, x: number, z: number): number {
    for (let y = CHUNK_HEIGHT - 1; y >= 0; y--) {
        if (chunk.blocks[blockIndex(x, y, z)] !== BlockType.Air) return y
    }
    return 0
}
