// Procedural pixel-art style textures (no external image assets), drawn
// on a small canvas and tiled with nearest-neighbor filtering for a
// blocky, Minecraft-like look.
import * as THREE from 'three'

const TEXTURE_SIZE = 16

function makeTexture(baseColor: string, speckleColors: string[]): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = TEXTURE_SIZE
    canvas.height = TEXTURE_SIZE
    const ctx = canvas.getContext('2d')!

    ctx.fillStyle = baseColor
    ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)

    for (let x = 0; x < TEXTURE_SIZE; x++) {
        for (let y = 0; y < TEXTURE_SIZE; y++) {
            if (Math.random() < 0.35) {
                ctx.fillStyle = speckleColors[Math.floor(Math.random() * speckleColors.length)]
                ctx.fillRect(x, y, 1, 1)
            }
        }
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.magFilter = THREE.NearestFilter
    texture.minFilter = THREE.NearestFilter
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
}

function grassSideTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = TEXTURE_SIZE
    canvas.height = TEXTURE_SIZE
    const ctx = canvas.getContext('2d')!

    ctx.fillStyle = '#7a5636'
    ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE)
    ctx.fillStyle = '#4f8a3d'
    ctx.fillRect(0, 0, TEXTURE_SIZE, 4)

    for (let x = 0; x < TEXTURE_SIZE; x++) {
        for (let y = 0; y < TEXTURE_SIZE; y++) {
            if (Math.random() < 0.3) {
                const color = y < 4 ? '#5c9e49' : '#6b4a2c'
                ctx.fillStyle = color
                ctx.fillRect(x, y, 1, 1)
            }
        }
    }

    const texture = new THREE.CanvasTexture(canvas)
    texture.magFilter = THREE.NearestFilter
    texture.minFilter = THREE.NearestFilter
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
}

export interface BlockTextures {
    grassTop: THREE.CanvasTexture
    grassSide: THREE.CanvasTexture
    dirt: THREE.CanvasTexture
    stone: THREE.CanvasTexture
    wood: THREE.CanvasTexture
    leaves: THREE.CanvasTexture
}

export function createBlockTextures(): BlockTextures {
    return {
        grassTop: makeTexture('#5c9e49', ['#4f8a3d', '#6bb057', '#457a34']),
        grassSide: grassSideTexture(),
        dirt: makeTexture('#6b4a2c', ['#5c3f25', '#7c5636', '#4f3620']),
        stone: makeTexture('#8a8a8a', ['#7a7a7a', '#969696', '#6f6f6f']),
        wood: makeTexture('#5a3d21', ['#4a3119', '#6b4a28', '#3f2a15']),
        leaves: makeTexture('#3d7a34', ['#336327', '#468c3c', '#2c5522']),
    }
}

export function createMaterials(textures: BlockTextures): Map<string, THREE.MeshStandardMaterial> {
    const materials = new Map<string, THREE.MeshStandardMaterial>()
    materials.set('grass:up', new THREE.MeshStandardMaterial({ map: textures.grassTop }))
    materials.set('grass:down', new THREE.MeshStandardMaterial({ map: textures.dirt }))
    materials.set('grass:side', new THREE.MeshStandardMaterial({ map: textures.grassSide }))
    materials.set('2:all', new THREE.MeshStandardMaterial({ map: textures.dirt }))
    materials.set('3:all', new THREE.MeshStandardMaterial({ map: textures.stone }))
    materials.set('4:all', new THREE.MeshStandardMaterial({ map: textures.wood }))
    materials.set(
        '5:all',
        new THREE.MeshStandardMaterial({ map: textures.leaves, transparent: true, opacity: 0.95 }),
    )
    return materials
}
