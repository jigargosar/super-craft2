import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { surfaceHeight } from '../terrain/chunk'

const MOVE_SPEED = 12

// Standing eye height above the block you're on top of.
const EYE_HEIGHT = 1.7
// How briskly the camera catches up to the surface. Speed is proportional to
// the gap left to climb (far = fast, near-top = gentle). Raise this to make
// the whole lift quicker.
const RAISE_RATE = 5
// Floor on the rise speed (units/sec) so the last bit near the top doesn't
// crawl the way pure proportional easing does — keeps the finish snappy.
const MIN_RISE = 6

// Scroll-wheel FOV zoom for the fly camera (orbit has its own dolly zoom).
// Smaller fov = zoomed in. One wheel notch nudges fov by ZOOM_STEP.
const FOV_MIN = 35
const FOV_MAX = 100
const ZOOM_STEP = 3

// Free-fly WASD movement, shared by the first-person and third-person
// camera modes since there's no player entity yet (that arrives in Phase 2).
// `active` gates whether movement is applied, since this camera rig now
// stays mounted even when a different camera mode is active (keeps its
// position instead of resetting on every switch).
export function useFlyMovement(active: boolean) {
    const keys = useRef<Record<string, boolean>>({})
    const zoom = useRef(0)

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

    // Wheel -> FOV zoom, only while a fly camera is active. Scroll up (deltaY
    // < 0) zooms in (lowers fov); the frame loop applies the accumulated notch.
    useEffect(() => {
        if (!active) return
        const onWheel = (e: WheelEvent) => {
            zoom.current += Math.sign(e.deltaY) * ZOOM_STEP
        }
        window.addEventListener('wheel', onWheel, { passive: true })
        return () => window.removeEventListener('wheel', onWheel)
    }, [active])

    const direction = new THREE.Vector3()
    const sideways = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)

    useFrame((state, delta) => {
        if (!active) {
            zoom.current = 0
            return
        }

        const camera = state.camera

        // Apply any accumulated wheel zoom to the fly camera's FOV.
        if (zoom.current !== 0 && camera instanceof THREE.PerspectiveCamera) {
            camera.fov = THREE.MathUtils.clamp(camera.fov + zoom.current, FOV_MIN, FOV_MAX)
            camera.updateProjectionMatrix()
            zoom.current = 0
        }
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

        // Surface-follow floor: never sit below the top of the column under
        // you. Fly up freely, but if you're below the surface (walked over a
        // taller column, or dipped down), rise smoothly to sit on top of it.
        const targetY = surfaceHeight(camera.position.x, camera.position.z) + EYE_HEIGHT
        if (camera.position.y < targetY) {
            const gap = targetY - camera.position.y
            const speed = Math.max(gap * RAISE_RATE, MIN_RISE)
            camera.position.y = Math.min(targetY, camera.position.y + speed * delta)
        }
    })
}
