import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { inChunk, surfaceHeight } from '../terrain/chunk'

// Longest frame we'll simulate. R3F hands useFrame `clock.getDelta()`
// unclamped, so returning to a backgrounded tab arrives as one huge step —
// which would teleport the camera, and launch it in walk mode where delta is
// multiplied in twice. Capping makes that one slow frame instead of a jump.
const MAX_DELTA = 0.1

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

// Walk mode only. GRAVITY/JUMP_SPEED give a ~1.3 block hop with ~0.65s of
// hang time, which lands close to Minecraft's feel.
const GRAVITY = -25
const JUMP_SPEED = 8
// Slack for "am I standing on the floor", so float error doesn't strand you
// a hair above it (which would read as airborne and block jumping).
const GROUND_EPSILON = 1e-3
// Tallest rise you can walk up without jumping. One block is a step; taller
// is a wall, and walking into a wall refuses the move rather than lifting you
// up its face.
const STEP_HEIGHT = 1

// Scroll-wheel FOV zoom for the fly camera (orbit has its own dolly zoom).
// Smaller fov = zoomed in. One wheel notch nudges fov by ZOOM_STEP.
const FOV_MIN = 35
const FOV_MAX = 100
const ZOOM_STEP = 3

// WASD movement for the shared first/third-person camera. `active` gates
// whether movement is applied at all, since the rig stays mounted even when
// orbit is showing (keeps its position instead of resetting on every switch).
// `walk` switches from free flight to grounded movement: gravity, a jump, no
// vertical keys. Third-person still flies, so it doubles as the way back up.
export function useFlyMovement(active: boolean, walk: boolean) {
    const keys = useRef<Record<string, boolean>>({})
    const zoom = useRef(0)
    const velocityY = useRef(0)
    const grounded = useRef(false)

    // Entering walk mode from a flying camera can leave you in mid-air, so
    // start airborne and let gravity bring you down from wherever you were.
    useEffect(() => {
        if (walk) {
            grounded.current = false
            velocityY.current = 0
        }
    }, [walk])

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

    useFrame((state, rawDelta) => {
        if (!active) {
            zoom.current = 0
            return
        }

        const delta = THREE.MathUtils.clamp(rawDelta, 0, MAX_DELTA)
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
        // Vertical keys are flight only — in walk mode Space is the jump,
        // handled below, and Shift does nothing.
        if (!walk && keys.current['Space']) move.y += 1
        if (!walk && keys.current['ShiftLeft']) move.y -= 1

        if (move.lengthSq() > 0) {
            move.normalize().multiplyScalar(MOVE_SPEED * delta)
            // Standing on a column, your feet are its top face — not your
            // current eye height, which lags behind while the step-up lift is
            // still playing out. Measuring the lagging value made consecutive
            // stairs read as too tall and refused every other step.
            const feet = grounded.current
                ? surfaceHeight(camera.position.x, camera.position.z)
                : camera.position.y - EYE_HEIGHT
            // Already outside the chunk — flew out in third-person, then
            // switched to first. The edge wall keeps you from leaving; it
            // shouldn't also freeze you in place once you're out there.
            const stranded = !inChunk(camera.position.x, camera.position.z)
            if (!walk || stranded) {
                camera.position.add(move)
            } else {
                // One axis at a time, so a wall met at an angle slides you
                // along it instead of stopping you dead. The z test runs from
                // the already-moved x — that column is the diagonal, which is
                // what keeps you from cutting an outside corner.
                if (canStepTo(camera.position.x + move.x, camera.position.z, feet)) {
                    camera.position.x += move.x
                }
                if (canStepTo(camera.position.x, camera.position.z + move.z, feet)) {
                    camera.position.z += move.z
                }
            }
        }

        const targetY = surfaceHeight(camera.position.x, camera.position.z) + EYE_HEIGHT

        if (!walk) {
            // Flying: never sit below the top of the column under you. Fly up
            // freely, but if you're below the surface (walked over a taller
            // column, or dipped down), rise smoothly to sit on top of it.
            if (camera.position.y < targetY) {
                camera.position.y = riseToward(camera.position.y, targetY, delta)
            }
            return
        }

        // Walking. Jump first, so the airborne branch below carries it out on
        // this same frame.
        if (keys.current['Space'] && grounded.current) {
            grounded.current = false
            velocityY.current = JUMP_SPEED
        }

        if (grounded.current) {
            const drop = camera.position.y - targetY
            if (drop > STEP_HEIGHT + GROUND_EPSILON) {
                // Ground fell away underneath — walked off a real edge.
                grounded.current = false
                velocityY.current = 0
            } else if (drop > GROUND_EPSILON) {
                // A step down, not a cliff. Stay planted and follow it down.
                // Left to gravity you outrun the fall at MOVE_SPEED and glide
                // a couple of blocks above every downhill slope.
                camera.position.y = targetY
            } else if (camera.position.y < targetY) {
                // Ground rose underneath — step up onto it, same smooth lift
                // as flying mode rather than a jolt.
                camera.position.y = riseToward(camera.position.y, targetY, delta)
            }
            return
        }

        velocityY.current += GRAVITY * delta
        camera.position.y += velocityY.current * delta

        // Only a descent lands. Without the velocity check, a jump started
        // while still below targetY — which is most of the time on rising
        // ground — is cancelled on its first frame, before gravity has
        // carried you past the target.
        if (velocityY.current <= 0 && camera.position.y <= targetY) {
            camera.position.y = targetY
            velocityY.current = 0
            grounded.current = true
        }
    })
}

// Can a walker enter the column at (x, z)? Feet height, not eye height, is
// what has to clear the step — so a jump carries you onto a ledge that walking
// straight at it would refuse. Whole move is refused, not just the blocked
// axis, so hitting a wall at an angle stops you rather than sliding along it.
function canStepTo(x: number, z: number, feetY: number) {
    // Off the chunk is a wall, not a drop. surfaceHeight answers 0 out there,
    // which the step test would read as a free descent — and once you're down
    // there the same test refuses the climb back in, stranding you.
    if (!inChunk(x, z)) return false
    return surfaceHeight(x, z) - feetY <= STEP_HEIGHT
}

// Proportional lift toward the surface: fast while far, gentle near the top,
// with MIN_RISE keeping the last stretch from crawling. Never overshoots.
function riseToward(y: number, targetY: number, delta: number) {
    const speed = Math.max((targetY - y) * RAISE_RATE, MIN_RISE)
    return Math.min(targetY, y + speed * delta)
}
