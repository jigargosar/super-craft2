// Greedy voxel mesher: merges adjacent same-material faces into larger
// quads instead of emitting one quad per block face. Algorithm structure
// follows the classic public-domain greedy mesher (mikolalysenko/voxel-mesh,
// https://0fps.net/2012/06/30/meshing-in-a-minecraft-game/) adapted to this
// project's chunk layout and material system.
import { BlockType, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_WIDTH, getBlock, type ChunkData } from './types'

export type FaceDirection = 'up' | 'down' | 'side'

export function materialKey(block: BlockType, dir: FaceDirection): string {
    if (block === BlockType.Grass) return `grass:${dir}`
    return `${block}:all`
}

export interface MeshGroup {
    positions: number[]
    normals: number[]
    uvs: number[]
    indices: number[]
}

const DIMS: [number, number, number] = [CHUNK_WIDTH, CHUNK_HEIGHT, CHUNK_DEPTH]

function isOpaque(block: BlockType): boolean {
    return block !== BlockType.Air
}

interface MaskCell {
    block: BlockType
    dir: FaceDirection
    sign: 1 | -1
}

export function meshChunk(chunk: ChunkData): Map<string, MeshGroup> {
    const groups = new Map<string, MeshGroup>()

    for (let d = 0; d < 3; d++) {
        const u = (d + 1) % 3
        const v = (d + 2) % 3
        const x = [0, 0, 0]
        const q = [0, 0, 0]
        q[d] = 1

        const mask: (MaskCell | null)[] = new Array(DIMS[u] * DIMS[v])

        for (x[d] = -1; x[d] < DIMS[d]; ) {
            let n = 0
            for (x[v] = 0; x[v] < DIMS[v]; x[v]++) {
                for (x[u] = 0; x[u] < DIMS[u]; x[u]++, n++) {
                    const a = x[d] >= 0 ? getBlock(chunk, x[0], x[1], x[2]) : BlockType.Air
                    const bx = [x[0] + q[0], x[1] + q[1], x[2] + q[2]]
                    const b = x[d] < DIMS[d] - 1 ? getBlock(chunk, bx[0], bx[1], bx[2]) : BlockType.Air

                    const aOpaque = isOpaque(a)
                    const bOpaque = isOpaque(b)
                    if (aOpaque === bOpaque) {
                        mask[n] = null
                        continue
                    }

                    const facingBlock = aOpaque ? a : b
                    const sign: 1 | -1 = aOpaque ? 1 : -1
                    const dir: FaceDirection = d === 1 ? (sign > 0 ? 'up' : 'down') : 'side'
                    mask[n] = { block: facingBlock, dir, sign }
                }
            }

            x[d]++

            n = 0
            for (let j = 0; j < DIMS[v]; j++) {
                for (let i = 0; i < DIMS[u]; ) {
                    const cell = mask[n]
                    if (!cell) {
                        i++
                        n++
                        continue
                    }

                    let w = 1
                    while (i + w < DIMS[u] && sameCell(mask[n + w], cell)) w++

                    let h = 1
                    outer: while (j + h < DIMS[v]) {
                        for (let k = 0; k < w; k++) {
                            if (!sameCell(mask[n + k + h * DIMS[u]], cell)) break outer
                        }
                        h++
                    }

                    x[u] = i
                    x[v] = j
                    const du = [0, 0, 0]
                    const dv = [0, 0, 0]
                    du[u] = w
                    dv[v] = h

                    addQuad(groups, materialKey(cell.block, cell.dir), x, du, dv, d, cell.sign, w, h)

                    for (let l = 0; l < h; l++) {
                        for (let k = 0; k < w; k++) {
                            mask[n + k + l * DIMS[u]] = null
                        }
                    }
                    i += w
                    n += w
                }
            }
        }
    }

    return groups
}

function sameCell(a: MaskCell | null, b: MaskCell): boolean {
    return a !== null && a.block === b.block && a.dir === b.dir && a.sign === b.sign
}

function addQuad(
    groups: Map<string, MeshGroup>,
    key: string,
    x: number[],
    du: number[],
    dv: number[],
    axis: number,
    sign: 1 | -1,
    w: number,
    h: number,
): void {
    let group = groups.get(key)
    if (!group) {
        group = { positions: [], normals: [], uvs: [], indices: [] }
        groups.set(key, group)
    }

    const p0 = [x[0], x[1], x[2]]
    const p1 = [x[0] + du[0], x[1] + du[1], x[2] + du[2]]
    const p2 = [x[0] + du[0] + dv[0], x[1] + du[1] + dv[1], x[2] + du[2] + dv[2]]
    const p3 = [x[0] + dv[0], x[1] + dv[1], x[2] + dv[2]]

    const normal = [0, 0, 0]
    normal[axis] = sign

    const base = group.positions.length / 3
    const verts = sign > 0 ? [p0, p1, p2, p3] : [p0, p3, p2, p1]
    for (const p of verts) {
        group.positions.push(p[0], p[1], p[2])
        group.normals.push(normal[0], normal[1], normal[2])
    }

    const uvW = axis === 0 ? h : w
    const uvH = axis === 0 ? w : h
    group.uvs.push(0, 0, uvW, 0, uvW, uvH, 0, uvH)

    group.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
}
