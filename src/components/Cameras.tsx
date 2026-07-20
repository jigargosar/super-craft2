import { OrbitControls, PerspectiveCamera, PointerLockControls } from '@react-three/drei'
import { useFlyMovement } from './FlyMovement'

export type CameraMode = 'orbit' | 'first' | 'third'

interface CamerasProps {
    mode: CameraMode
}

export function Cameras({ mode }: CamerasProps) {
    if (mode === 'orbit') {
        return (
            <>
                <PerspectiveCamera makeDefault position={[32, 55, 90]} fov={55} />
                <OrbitControls target={[32, 10, 32]} maxPolarAngle={Math.PI / 2.05} />
            </>
        )
    }

    return <FreeFlyCamera thirdPerson={mode === 'third'} />
}

function FreeFlyCamera({ thirdPerson }: { thirdPerson: boolean }) {
    useFlyMovement()
    return (
        <>
            <PerspectiveCamera makeDefault position={[32, 25, 32]} fov={thirdPerson ? 65 : 75} />
            <PointerLockControls />
        </>
    )
}
