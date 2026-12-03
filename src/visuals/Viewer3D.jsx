import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { buildScene, getMotion, KIND_COLORS, movementPath, ROLE_COLORS } from './skeleton'

const SPHERE = new THREE.SphereGeometry(1, 20, 14)
const CYLINDER = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true)
const BOX = new THREE.BoxGeometry(1, 1, 1)
const CONE = new THREE.ConeGeometry(0.035, 0.08, 14)

const materials = new Map()
function material(kind) {
  if (!materials.has(kind)) {
    const active = kind in ROLE_COLORS
    materials.set(
      kind,
      new THREE.MeshStandardMaterial({
        color: KIND_COLORS[kind],
        roughness: kind === 'metal' ? 0.3 : 0.62,
        metalness: kind === 'metal' ? 0.7 : 0.08,
        emissive: active ? KIND_COLORS[kind] : '#000000',
        emissiveIntensity: kind === 'primary' ? 0.38 : active ? 0.22 : 0,
      }),
    )
  }
  return materials.get(kind)
}

const UP = new THREE.Vector3(0, 1, 0)
const vec = (a) => new THREE.Vector3(...a)

function Capsule({ a, b, r, kind }) {
  const from = vec(a)
  const to = vec(b)
  const dir = to.clone().sub(from)
  const length = dir.length()
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize())
  const mat = material(kind)
  return (
    <group>
      <mesh geometry={CYLINDER} material={mat} position={from.clone().add(to).multiplyScalar(0.5)} quaternion={quat} scale={[r, length, r]} />
      <mesh geometry={SPHERE} material={mat} position={from} scale={r} />
      <mesh geometry={SPHERE} material={mat} position={to} scale={r} />
    </group>
  )
}

function Blob({ c, axes, r, kind }) {
  const matrix = new THREE.Matrix4().makeBasis(vec(axes[0]), vec(axes[1]), vec(axes[2]))
  if (matrix.determinant() < 0) matrix.makeBasis(vec(axes[0]).negate(), vec(axes[1]), vec(axes[2]))
  return <mesh geometry={SPHERE} material={material(kind)} position={c} quaternion={new THREE.Quaternion().setFromRotationMatrix(matrix)} scale={r} />
}

function Arrow({ points }) {
  const { tube, tip, quat } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map(vec))
    const end = curve.getPoint(1)
    return {
      tube: new THREE.TubeGeometry(curve, 40, 0.008, 8),
      tip: end,
      quat: new THREE.Quaternion().setFromUnitVectors(UP, curve.getTangent(1).normalize()),
    }
  }, [points])
  useEffect(() => () => tube.dispose(), [tube])
  const mat = <meshBasicMaterial color="#a3e635" />
  return (
    <group>
      <mesh geometry={tube}>{mat}</mesh>
      <mesh geometry={CONE} position={tip} quaternion={quat}>{mat}</mesh>
    </group>
  )
}

/** Eased loop: hold at start, move, hold at end, return a little slower. */
function phaseAt(time) {
  const ease = (x) => x * x * (3 - 2 * x)
  const t = time % 4.4
  if (t < 0.5) return 0
  if (t < 1.9) return ease((t - 0.5) / 1.4)
  if (t < 2.4) return 1
  return 1 - ease((t - 2.4) / 2)
}

function Figure({ exercise, playing, phase, onPhase }) {
  const clock = useRef(0)
  const [t, setT] = useState(phase)
  useFrame((_, delta) => {
    if (!playing) return
    clock.current += Math.min(delta, 0.1)
    const next = phaseAt(clock.current)
    if (next !== t) {
      setT(next)
      onPhase?.(next)
    }
  })
  const current = playing ? t : phase
  const scene = buildScene(exercise, current)
  const path = useMemo(() => movementPath(exercise), [exercise])
  return (
    <group>
      {scene.capsules.map((c, i) => <Capsule key={i} {...c} />)}
      {scene.blobs.map((b, i) => <Blob key={i} {...b} />)}
      {scene.boxes.map((b, i) => (
        <mesh key={i} geometry={BOX} material={material('box')} position={b.at} scale={b.size} rotation={[((b.tilt ?? 0) * Math.PI) / 180, 0, 0]} />
      ))}
      {path && <Arrow points={path} />}
    </group>
  )
}

function CameraRig({ exercise, azimuth }) {
  const { camera, gl, invalidate } = useThree()
  useEffect(() => {
    // Frame the whole movement.
    const bounds = new THREE.Box3()
    for (const t of [0, 0.5, 1]) {
      const scene = buildScene(exercise, t)
      scene.blobs.forEach((b) => bounds.expandByPoint(vec(b.c)))
      scene.capsules.filter((c) => c.kind === 'body').forEach((c) => bounds.expandByPoint(vec(c.a)).expandByPoint(vec(c.b)))
    }
    const center = bounds.getCenter(new THREE.Vector3())
    const radius = bounds.getSize(new THREE.Vector3()).length() / 2 + 0.12
    const distance = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 0.97
    // `azimuth` shares its sign convention with the SVG projector.
    const a = (azimuth * Math.PI) / 180
    camera.position.set(center.x + Math.sin(a) * distance * 0.98, center.y + distance * 0.28, center.z + Math.cos(a) * distance * 0.98)
    const controls = new OrbitControls(camera, gl.domElement)
    controls.target.copy(center)
    controls.enablePan = false
    // Wheel and vertical swipes belong to the page, so the viewer never traps scrolling.
    controls.enableZoom = false
    gl.domElement.style.touchAction = 'pan-y'
    controls.maxPolarAngle = Math.PI * 0.55
    controls.addEventListener('change', invalidate)
    controls.update()
    invalidate()
    return () => controls.dispose()
  }, [exercise, azimuth, camera, gl, invalidate])
  return null
}

export default function Viewer3D({ exercise, playing, phase, onPhase, azimuth }) {
  return (
    <Canvas
      key={exercise.id}
      dpr={[1, 2]}
      frameloop={playing ? 'always' : 'demand'}
      camera={{ fov: 34, near: 0.05, far: 40 }}
      style={{ touchAction: 'pan-y' }}
    >
      <hemisphereLight args={['#ffffff', '#1b2233', 1.35]} />
      <directionalLight position={[2, 4, 3]} intensity={1.5} />
      <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#9db4ff" />
      <gridHelper args={[3, 12, '#475069', '#2b3246']} />
      <Figure exercise={exercise} playing={playing} phase={phase} onPhase={onPhase} />
      <CameraRig exercise={exercise} azimuth={azimuth ?? getMotion(exercise).view} />
    </Canvas>
  )
}
