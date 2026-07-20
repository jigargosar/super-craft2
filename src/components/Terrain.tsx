import { useMemo } from 'react'
import * as THREE from 'three'
import { generateChunk } from '../terrain/generate'
import { meshChunk } from '../terrain/mesh'
import { meshWater } from '../terrain/water'
import { createBlockTextures, createMaterials } from '../textures/textures'

function buildGeometry(group: { positions: number[]; normals: number[]; uvs: number[]; indices: number[] }) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(group.positions, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(group.normals, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(group.uvs, 2))
    geometry.setIndex(group.indices)
    return geometry
}

export function Terrain() {
    const { meshes, waterGeometry } = useMemo(() => {
        const chunk = generateChunk()
        const groups = meshChunk(chunk)
        const textures = createBlockTextures()
        const materials = createMaterials(textures)

        const meshes: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = []
        for (const [key, group] of groups) {
            const material = materials.get(key)
            if (!material) continue
            meshes.push({ geometry: buildGeometry(group), material })
        }

        const water = meshWater(chunk)
        const waterGeometry = new THREE.BufferGeometry()
        waterGeometry.setAttribute('position', new THREE.Float32BufferAttribute(water.positions, 3))
        waterGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(water.uvs, 2))
        waterGeometry.setIndex(water.indices)
        waterGeometry.computeVertexNormals()

        return { meshes, waterGeometry }
    }, [])

    return (
        <group>
            {meshes.map((m, i) => (
                <mesh key={i} geometry={m.geometry} material={m.material} castShadow receiveShadow />
            ))}
            <mesh geometry={waterGeometry} position={[0, 0.4, 0]} receiveShadow>
                <meshStandardMaterial color="#2d6b9e" transparent opacity={0.6} roughness={0.1} side={THREE.DoubleSide} />
            </mesh>
        </group>
    )
}
