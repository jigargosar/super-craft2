import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const MOVE_SPEED = 12

// Free-fly WASD movement, shared by the first-person and third-person
// camera modes since there's no player entity yet (that arrives in Phase 2).
// `active` gates whether movement is applied, since this camera rig now
// stays mounted even when a different camera mode is active (keeps its
// position instead of resetting on every switch).
export function useFlyMovement(active: boolean) {
    const keys = useRef<Record<string, boolean>>({})

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            keys.current[e.code] = true
        }
        const handleKeyUp = (e: KeyboardEvent) => {
            keys.current[e.code] = false
        }
        window.addEventListener('keydown', handleKeyDown)
        window.addEventListener('keyup', handleKeyUp)
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
            window.removeEventListener('keyup', handleKeyUp)
        }
    }, [])

    const direction = new THREE.Vector3()
    const sideways = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)

    useFrame((state, delta) => {
        if (!active) return

        const camera = state.camera
        camera.getWorldDirection(direction)
        direction.y = 0
        direction.normalize()
        sideways.crossVectors(direction, up).normalize()

        const move = new THREE.Vector3()
        if (keys.current['KeyW']) move.add(direction)
        if (keys.current['KeyS']) move.sub(direction)
        if (keys.current['KeyD']) move.add(sideways)
        if (keys.current['KeyA']) move.sub(sideways)
        if (keys.current['Space']) move.y += 1
        if (keys.current['ShiftLeft']) move.y -= 1

        if (move.lengthSq() > 0) {
            move.normalize().multiplyScalar(MOVE_SPEED * delta)
            camera.position.add(move)
        }
    })
}
