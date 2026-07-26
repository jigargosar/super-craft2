import { Edges } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { getChunk } from '../terrain/chunk'
import { raycastBlock, setBlock, type BlockHit } from '../terrain/edit'
import { BlockType } from '../terrain/types'

// Slightly larger than a block so the outline sits just outside the faces
// instead of z-fighting with them.
const HIGHLIGHT_SCALE = 1.002

// Aim at a block, left-click to break it, right-click to place. Only live
// while the pointer is locked, so clicking to enter mouse-look doesn't also
// dig a hole. `onEdit` tells the app the chunk changed and needs re-meshing;
// this component knows nothing about how that happens.
export function BlockEditing({ active, onEdit }: { active: boolean; onEdit: () => void }) {
    const camera = useThree((state) => state.camera)
    const [target, setTarget] = useState<BlockHit | null>(null)
    // The frame loop reads this; state is only for rendering the outline.
    const targetRef = useRef<BlockHit | null>(null)
    const direction = useRef(new THREE.Vector3())

    useFrame(() => {
        if (!active) {
            if (targetRef.current) {
                targetRef.current = null
                setTarget(null)
            }
            return
        }

        camera.getWorldDirection(direction.current)
        const hit = raycastBlock(
            getChunk(),
            camera.position.x,
            camera.position.y,
            camera.position.z,
            direction.current.x,
            direction.current.y,
            direction.current.z,
        )

        // Only push to React when the aimed-at block actually changes —
        // otherwise every frame re-renders the outline for nothing.
        const prev = targetRef.current
        const same = prev && hit && prev.x === hit.x && prev.y === hit.y && prev.z === hit.z
        if (!same) {
            targetRef.current = hit
            setTarget(hit)
        }
    })

    useEffect(() => {
        if (!active) return

        const onMouseDown = (e: MouseEvent) => {
            // Not locked means the first click is "enter mouse-look", not a dig.
            if (!document.pointerLockElement) return
            const hit = targetRef.current
            if (!hit) return

            const chunk = getChunk()
            const changed =
                e.button === 0
                    ? setBlock(chunk, hit.x, hit.y, hit.z, BlockType.Air)
                    : e.button === 2
                      ? setBlock(chunk, hit.placeX, hit.placeY, hit.placeZ, BlockType.Stone)
                      : false

            if (changed) onEdit()
        }
        // Right-click is place, so the browser menu has to stay out of the way.
        const onContextMenu = (e: Event) => e.preventDefault()

        window.addEventListener('mousedown', onMouseDown)
        window.addEventListener('contextmenu', onContextMenu)
        return () => {
            window.removeEventListener('mousedown', onMouseDown)
            window.removeEventListener('contextmenu', onContextMenu)
        }
    }, [active, onEdit])

    if (!target) return null
    return (
        // The cube itself is invisible; drei's Edges draws only the twelve
        // real edges. A wireframe material would also draw each face's
        // triangle diagonal, which reads as clutter on a block.
        <mesh position={[target.x + 0.5, target.y + 0.5, target.z + 0.5]}>
            <boxGeometry args={[HIGHLIGHT_SCALE, HIGHLIGHT_SCALE, HIGHLIGHT_SCALE]} />
            <meshBasicMaterial visible={false} />
            <Edges color="black" lineWidth={2} />
        </mesh>
    )
}
