import { OrbitControls, PerspectiveCamera, PointerLockControls } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFlyMovement } from './FlyMovement'

export type CameraMode = 'orbit' | 'first' | 'third'

interface CamerasProps {
    mode: CameraMode
}

// Both camera rigs stay mounted at all times and only `makeDefault` /
// controls toggle with the active mode. Unmounting and remounting a camera
// on every switch (the previous approach) resets its position each time —
// keeping them alive preserves where you left off, per the recommended R3F
// pattern for dynamic camera switching (conditional `makeDefault`, not
// conditional mounting).
export function Cameras({ mode }: CamerasProps) {
    const flying = mode !== 'orbit'
    useFlyMovement(flying)
    const flyCam = useRef<THREE.PerspectiveCamera>(null)

    // PointerLockControls' unmount only removes its own listeners, it never
    // calls exitPointerLock() — so an already-engaged lock survives leaving
    // flying mode unless we release it here explicitly.
    useEffect(() => {
        if (!flying && document.pointerLockElement) {
            document.exitPointerLock()
        }
    }, [flying])

    // First and third share one camera (only fov differs), so third-person's
    // look-angle carries into first-person. Level it on entry so you don't start
    // looking up. 'YXZ' Euler → x=pitch, y=yaw, z=roll.
    useEffect(() => {
        if (mode === 'first' && flyCam.current) {
            const e = new THREE.Euler(0, 0, 0, 'YXZ')
            e.setFromQuaternion(flyCam.current.quaternion)
            e.x = 0 // zero pitch (keep yaw)
            e.z = 0 // zero roll
            flyCam.current.quaternion.setFromEuler(e)
        }
    }, [mode])

    return (
        <>
            <PerspectiveCamera makeDefault={mode === 'orbit'} position={[32, 55, 90]} fov={55} />
            {mode === 'orbit' && <OrbitControls target={[32, 10, 32]} maxPolarAngle={Math.PI / 2.05} />}

            <PerspectiveCamera ref={flyCam} makeDefault={flying} position={[32, 25, 32]} fov={mode === 'third' ? 65 : 75} />
            {flying && <PointerLockControls selector="canvas" />}
        </>
    )
}
