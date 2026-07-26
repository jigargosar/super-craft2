import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { getChunk } from '../terrain/chunk'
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

// `version` bumps whenever a block is added or removed, which re-runs the
// mesher. Textures and materials deliberately sit in their own memo: they
// don't depend on the blocks, and rebuilding them per edit would leak a set
// of GPU textures every time you dig.
export function Terrain({ version = 0 }: { version?: number }) {
    const materials = useMemo(() => createMaterials(createBlockTextures()), [])

    const { meshes, waterGeometry } = useMemo(() => {
        const chunk = getChunk()
        const groups = meshChunk(chunk)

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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [materials, version])

    // The previous meshes' buffers are dead once a new set replaces them.
    useEffect(() => {
        return () => {
            for (const m of meshes) m.geometry.dispose()
            waterGeometry.dispose()
        }
    }, [meshes, waterGeometry])

    return (
        <group>
            {meshes.map((m, i) => (
                <mesh key={i} geometry={m.geometry} material={m.material} castShadow receiveShadow />
            ))}
            <mesh geometry={waterGeometry} receiveShadow>
                <meshStandardMaterial color="#2d6b9e" transparent opacity={0.6} roughness={0.1} side={THREE.DoubleSide} />
            </mesh>
        </group>
    )
}
