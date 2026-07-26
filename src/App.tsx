import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { Cameras, type CameraMode } from './components/Cameras'
import { Terrain } from './components/Terrain'
import { CHUNK_DEPTH, CHUNK_WIDTH } from './terrain/types'

const MODES: { id: CameraMode; label: string }[] = [
    { id: 'orbit', label: 'Orbit / Top-down' },
    { id: 'first', label: 'First-person' },
    { id: 'third', label: 'Third-person' },
]

// Number-key shortcuts for the camera modes: 1 god (orbit), 2 third, 3 first.
const MODE_KEYS: Record<string, CameraMode> = {
    Digit1: 'orbit',
    Digit2: 'third',
    Digit3: 'first',
}

export function App() {
    const [mode, setMode] = useState<CameraMode>('orbit')

    // Works around an initial-mount timing issue where the R3F canvas's
    // ResizeObserver measurement doesn't apply until a nudge after paint.
    useEffect(() => {
        const id = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 50)
        return () => window.clearTimeout(id)
    }, [])

    // Number-key shortcuts (1/2/3) to switch camera modes.
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const next = MODE_KEYS[e.code]
            if (next) setMode(next)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [])

    return (
        <div className="relative h-screen w-screen bg-sky-200">
            <Canvas shadows="percentage">
                <fog attach="fog" args={['#bfe3f2', 80, 260]} />
                <ambientLight intensity={0.55} />
                <directionalLight
                    position={[60, 90, 40]}
                    intensity={1.4}
                    castShadow
                    shadow-mapSize={[2048, 2048]}
                    shadow-camera-left={-80}
                    shadow-camera-right={80}
                    shadow-camera-top={80}
                    shadow-camera-bottom={-80}
                />
                <Terrain />
                <Cameras mode={mode} />
            </Canvas>

            <div className="absolute top-4 left-4 flex gap-2 rounded-lg bg-black/40 p-2 backdrop-blur">
                {MODES.map((m) => (
                    <button
                        key={m.id}
                        onClick={() => setMode(m.id)}
                        className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                            mode === m.id ? 'bg-white text-black' : 'text-white hover:bg-white/20'
                        }`}
                    >
                        {m.label}
                    </button>
                ))}
            </div>

            {mode !== 'orbit' && (
                <div className="pointer-events-none absolute bottom-4 left-4 rounded bg-black/40 px-3 py-1.5 text-xs text-white">
                    Click the scene to enable mouse-look. WASD to move,{' '}
                    {mode === 'first' ? 'Space to jump.' : 'Space/Shift for up/down.'}
                </div>
            )}

            <div className="pointer-events-none absolute bottom-4 right-4 rounded bg-black/40 px-3 py-1.5 text-xs text-white">
                Chunk: {CHUNK_WIDTH} x {CHUNK_DEPTH}
            </div>
        </div>
    )
}
