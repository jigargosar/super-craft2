import { Canvas } from '@react-three/fiber'
import { useCallback, useEffect, useState } from 'react'
import { BlockEditing } from './components/BlockEditing'
import { Cameras, type CameraMode } from './components/Cameras'
import { DayNight } from './components/DayNight'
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
    // Bumped on every block edit. Terrain re-meshes when it changes; nothing
    // else cares what the number is.
    const [edits, setEdits] = useState(0)
    const onEdit = useCallback(() => setEdits((n) => n + 1), [])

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
                <DayNight />
                <Terrain version={edits} />
                <BlockEditing active={mode === 'first'} onEdit={onEdit} />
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

            {mode === 'first' && (
                <div className="pointer-events-none absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white mix-blend-difference" />
            )}

            {mode !== 'orbit' && (
                <div className="pointer-events-none absolute bottom-4 left-4 rounded bg-black/40 px-3 py-1.5 text-xs text-white">
                    Click the scene to enable mouse-look. WASD to move,{' '}
                    {mode === 'first' ? 'Space to jump. Left-click breaks, right-click places.' : 'Space/Shift for up/down.'}
                </div>
            )}

            <div className="pointer-events-none absolute bottom-4 right-4 rounded bg-black/40 px-3 py-1.5 text-xs text-white">
                Chunk: {CHUNK_WIDTH} x {CHUNK_DEPTH}
            </div>
        </div>
    )
}
