import { createNoise2D } from 'simplex-noise'
import alea from './alea'
import { BlockType, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_WIDTH, SEA_LEVEL, blockIndex, type ChunkData } from './types'

const HILL_SCALE = 24
const HILL_AMPLITUDE = 5
const HILL_BASE = 13

const MOUNTAIN_SCALE = 70
const MOUNTAIN_THRESHOLD = 0.55
const MOUNTAIN_AMPLITUDE = 24

const TREE_GRID = 4
const TREE_CHANCE = 0.35
const TREE_MAX_SLOPE = 0.15

export function generateChunk(seed = 'super-craft2'): ChunkData {
    const rng = alea(seed)
    const hillNoise = createNoise2D(rng)
    const mountainNoise = createNoise2D(rng)
    const treeRng = alea(seed + ':trees')

    const blocks = new Uint8Array(CHUNK_WIDTH * CHUNK_DEPTH * CHUNK_HEIGHT)
    const heightMap = new Uint8Array(CHUNK_WIDTH * CHUNK_DEPTH)
    const mountainFactorMap = new Float32Array(CHUNK_WIDTH * CHUNK_DEPTH)

    for (let x = 0; x < CHUNK_WIDTH; x++) {
        for (let z = 0; z < CHUNK_DEPTH; z++) {
            const hill = hillNoise(x / HILL_SCALE, z / HILL_SCALE)
            const baseHeight = HILL_BASE + hill * HILL_AMPLITUDE

            const mountainRaw = mountainNoise(x / MOUNTAIN_SCALE, z / MOUNTAIN_SCALE)
            const mountainFactor = Math.max(0, (mountainRaw - MOUNTAIN_THRESHOLD) / (1 - MOUNTAIN_THRESHOLD))
            const mountainHeight = Math.pow(mountainFactor, 1.5) * MOUNTAIN_AMPLITUDE

            const height = Math.max(1, Math.min(CHUNK_HEIGHT - 3, Math.round(baseHeight + mountainHeight)))
            const columnIndex = x + z * CHUNK_WIDTH
            heightMap[columnIndex] = height
            mountainFactorMap[columnIndex] = mountainFactor

            for (let y = 0; y <= height; y++) {
                let block: BlockType = BlockType.Stone
                if (y === height) {
                    block = height > SEA_LEVEL ? BlockType.Grass : BlockType.Dirt
                } else if (y > height - 4) {
                    block = BlockType.Dirt
                }
                blocks[blockIndex(x, y, z)] = block
            }
        }
    }

    // Trees: one candidate per TREE_GRID x TREE_GRID cell, placed on flat
    // ground above sea level, skipped on steep mountain slopes.
    for (let gx = 0; gx < CHUNK_WIDTH; gx += TREE_GRID) {
        for (let gz = 0; gz < CHUNK_DEPTH; gz += TREE_GRID) {
            if (treeRng() > TREE_CHANCE) continue

            const x = gx + Math.floor(treeRng() * TREE_GRID)
            const z = gz + Math.floor(treeRng() * TREE_GRID)
            if (x >= CHUNK_WIDTH - 2 || z >= CHUNK_DEPTH - 2 || x < 2 || z < 2) continue

            const columnIndex = x + z * CHUNK_WIDTH
            const height = heightMap[columnIndex]
            if (height <= SEA_LEVEL) continue
            if (mountainFactorMap[columnIndex] > TREE_MAX_SLOPE) continue

            plantTree(blocks, x, height, z, treeRng)
        }
    }

    return { blocks, heightMap }
}

function plantTree(blocks: Uint8Array, x: number, groundY: number, z: number, rng: () => number): void {
    const trunkHeight = 4 + Math.floor(rng() * 3)
    const trunkTop = groundY + trunkHeight
    if (trunkTop + 2 >= CHUNK_HEIGHT) return

    for (let y = groundY + 1; y <= trunkTop; y++) {
        blocks[blockIndex(x, y, z)] = BlockType.Wood
    }

    for (let layer = 0; layer < 2; layer++) {
        const y = trunkTop - 1 + layer
        for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
                const bx = x + dx
                const bz = z + dz
                if (bx < 0 || bx >= CHUNK_WIDTH || bz < 0 || bz >= CHUNK_DEPTH) continue
                const idx = blockIndex(bx, y, bz)
                if (blocks[idx] === BlockType.Air) blocks[idx] = BlockType.Leaves
            }
        }
    }
    blocks[blockIndex(x, trunkTop + 1, z)] = BlockType.Leaves
}
