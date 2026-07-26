import { generateChunk } from './generate'
import { CHUNK_DEPTH, CHUNK_WIDTH, SEA_LEVEL, type ChunkData } from './types'

// One shared chunk for the whole app. generateChunk() is deterministic
// (fixed seed), so Terrain (rendering) and the camera (surface-follow)
// read the exact same terrain instead of each generating their own copy.
let cached: ChunkData | null = null

export function getChunk(): ChunkData {
    if (!cached) cached = generateChunk()
    return cached
}

// Is (x, z) inside the chunk at all? Callers that move a body need this
// separately from surfaceHeight, whose off-map 0 is indistinguishable from
// real ground at y = 0 and so reads as a walkable drop.
export function inChunk(x: number, z: number): boolean {
    const ix = Math.floor(x)
    const iz = Math.floor(z)
    return ix >= 0 && ix < CHUNK_WIDTH && iz >= 0 && iz < CHUNK_DEPTH
}

// World-space top face of the column under (x, z). heightMap stores the y
// index of the topmost solid block; a block spans [y, y+1], so the surface
// you stand on is at y + 1. Water counts as solid — below sea level the
// surface is the water's top face, not the lake bed, so surface-follow puts
// you on the water rather than under it. Outside the chunk there's no
// ground -> 0.
export function surfaceHeight(x: number, z: number): number {
    const chunk = getChunk()
    const ix = Math.floor(x)
    const iz = Math.floor(z)
    if (ix < 0 || ix >= CHUNK_WIDTH || iz < 0 || iz >= CHUNK_DEPTH) return 0
    const ground = chunk.heightMap[ix + iz * CHUNK_WIDTH] + 1
    return Math.max(ground, SEA_LEVEL)
}