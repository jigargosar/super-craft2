import { OrbitControls, PerspectiveCamera, PointerLockControls } from '@react-three/drei'
import { useEffect } from 'react'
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

    // PointerLockControls' unmount only removes its own listeners, it never
    // calls exitPointerLock() — so an already-engaged lock survives leaving
    // flying mode unless we release it here explicitly.
    useEffect(() => {
        if (!flying && document.pointerLockElement) {
            document.exitPointerLock()
        }
    }, [flying])

    return (
        <>
            <PerspectiveCamera makeDefault={mode === 'orbit'} position={[32, 55, 90]} fov={55} />
            {mode === 'orbit' && <OrbitControls target={[32, 10, 32]} maxPolarAngle={Math.PI / 2.05} />}

            <PerspectiveCamera makeDefault={flying} position={[32, 25, 32]} fov={mode === 'third' ? 65 : 75} />
            {flying && <PointerLockControls selector="canvas" />}
        </>
    )
}
