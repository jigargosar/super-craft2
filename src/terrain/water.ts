// Water is rendered as a flat translucent surface at sea level, not as full
// voxel blocks — simpler than meshing water blocks, and reasonable for a
// first pass since only shallow lakes/pools are expected in Phase 1 terrain.
// It is block-aligned though: the surface is the top face of block
// SEA_LEVEL - 1, the same size and position any other block there would have.
import { CHUNK_DEPTH, CHUNK_WIDTH, SEA_LEVEL, type ChunkData } from './types'

export interface WaterMesh {
    positions: number[]
    uvs: number[]
    indices: number[]
}

export function meshWater(chunk: ChunkData): WaterMesh {
    // A column gets water only if block SEA_LEVEL - 1 is free, i.e. its ground
    // top (heightMap + 1) is below SEA_LEVEL. A column topping out exactly at
    // SEA_LEVEL is shore — covering it would put the water quad and the
    // block's top face on the same plane.
    const underwater = new Uint8Array(CHUNK_WIDTH * CHUNK_DEPTH)
    for (let i = 0; i < underwater.length; i++) {
        underwater[i] = chunk.heightMap[i] + 1 < SEA_LEVEL ? 1 : 0
    }

    const positions: number[] = []
    const uvs: number[] = []
    const indices: number[] = []

    const visited = new Uint8Array(CHUNK_WIDTH * CHUNK_DEPTH)
    for (let z = 0; z < CHUNK_DEPTH; z++) {
        for (let x = 0; x < CHUNK_WIDTH; ) {
            const idx = x + z * CHUNK_WIDTH
            if (!underwater[idx] || visited[idx]) {
                x++
                continue
            }

            let w = 1
            while (x + w < CHUNK_WIDTH && underwater[x + w + z * CHUNK_WIDTH] && !visited[x + w + z * CHUNK_WIDTH]) {
                w++
            }

            let h = 1
            outer: while (z + h < CHUNK_DEPTH) {
                for (let k = 0; k < w; k++) {
                    const i2 = x + k + (z + h) * CHUNK_WIDTH
                    if (!underwater[i2] || visited[i2]) break outer
                }
                h++
            }

            for (let dz = 0; dz < h; dz++) {
                for (let dx = 0; dx < w; dx++) {
                    visited[x + dx + (z + dz) * CHUNK_WIDTH] = 1
                }
            }

            const base = positions.length / 3
            const y = SEA_LEVEL
            positions.push(x, y, z, x + w, y, z, x + w, y, z + h, x, y, z + h)
            uvs.push(0, 0, w, 0, w, h, 0, h)
            indices.push(base, base + 1, base + 2, base, base + 2, base + 3)

            x += w
        }
    }

    return { positions, uvs, indices }
}
