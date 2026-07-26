import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'

// Seconds for one full day/night cycle. Short enough that you see a sunset
// without waiting, long enough that midday isn't over in a moment.
// Short while we're still looking at it — raise it once the colours are right.
const DAY_LENGTH = 60

// The sun rides a tilted circle rather than straight overhead, so shadows
// sweep sideways across the terrain instead of just shortening.
const SUN_TILT = 0.4

const DAY_AMBIENT = 0.55
// Deliberately brighter than a real night: there are no light sources yet, so
// a realistic 0.07 leaves you unable to see anything at all. Drop it back once
// placeable lights exist.
const NIGHT_AMBIENT = 0.25
const SUN_INTENSITY = 1.4

// Sky and fog share a colour so the horizon dissolves instead of ending in a
// hard line. Dusk sits between the other two and is what sunset looks like.
const DAY_SKY = new THREE.Color('#bfe3f2')
const DUSK_SKY = new THREE.Color('#e8834a')
const NIGHT_SKY = new THREE.Color('#070b16')

const SUN_COLOR = new THREE.Color('#fff6e0')
const DUSK_SUN = new THREE.Color('#ff8c42')

// How high the sun has to climb before it counts as daylight. Below the first
// value it's night; between the two is dawn or dusk, which is where all the
// colour is.
const DUSK = -0.15
const DAWN = 0.25

const skyColor = new THREE.Color()

// Owns the whole sky: sun position, light levels, sky and fog colour. Nothing
// else in the app knows what time it is, and this knows nothing about terrain.
export function DayNight() {
    const sun = useRef<THREE.DirectionalLight>(null)
    const ambient = useRef<THREE.AmbientLight>(null)
    const scene = useThree((state) => state.scene)

    // The scene paints its own background now, so the page colour behind the
    // canvas never shows through.
    useEffect(() => {
        scene.background = new THREE.Color(DAY_SKY)
    }, [scene])

    useFrame(({ clock }) => {
        // Start a little after sunrise rather than at midnight, so a fresh
        // load opens in daylight.
        const t = (clock.elapsedTime / DAY_LENGTH + 0.15) % 1
        const angle = t * Math.PI * 2

        const height = Math.sin(angle)
        const daylight = THREE.MathUtils.smoothstep(height, DUSK, DAWN)
        // Peaks halfway through the dawn/dusk band and falls off either side —
        // that's the window where the sky burns orange.
        const golden = 1 - Math.abs(daylight * 2 - 1)

        if (sun.current) {
            sun.current.position.set(Math.cos(angle) * 120, height * 120, Math.cos(angle) * SUN_TILT * 120)
            sun.current.intensity = SUN_INTENSITY * daylight
            sun.current.color.copy(SUN_COLOR).lerp(DUSK_SUN, golden)
            // A sun below the horizon still casting shadows looks broken.
            sun.current.castShadow = daylight > 0.05
        }
        if (ambient.current) {
            ambient.current.intensity = THREE.MathUtils.lerp(NIGHT_AMBIENT, DAY_AMBIENT, daylight)
        }

        skyColor.copy(NIGHT_SKY).lerp(DAY_SKY, daylight).lerp(DUSK_SKY, golden * 0.7)
        if (scene.background instanceof THREE.Color) scene.background.copy(skyColor)
        if (scene.fog) scene.fog.color.copy(skyColor)
    })

    return (
        <>
            <fog attach="fog" args={['#bfe3f2', 80, 300]} />
            <ambientLight ref={ambient} intensity={DAY_AMBIENT} />
            <directionalLight
                ref={sun}
                position={[60, 90, 40]}
                intensity={SUN_INTENSITY}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-80}
                shadow-camera-right={80}
                shadow-camera-top={80}
                shadow-camera-bottom={-80}
            />
        </>
    )
}
