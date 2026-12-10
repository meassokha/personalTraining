/** Draws one frame of the demonstration figure to an image, for banners. */
import * as THREE from 'three'
import { buildScene, getMotion, KIND_COLORS, ROLE_COLORS } from './skeleton'

const SIZE = 480
const UP = new THREE.Vector3(0, 1, 0)
const vec = (a) => new THREE.Vector3(...a)
// Seen mostly from behind, so the camera goes round the back for these.
const BACK_MUSCLES = ['traps', 'postDelt', 'rhomboids', 'lats', 'erectors', 'triceps', 'gluteMax', 'gluteMed', 'hams', 'gastroc', 'soleus']

const cache = new Map()
let renderer = null
let kit = null

function setup() {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(SIZE, SIZE, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
  }
  kit ??= {
    sphere: new THREE.SphereGeometry(1, 20, 14),
    cylinder: new THREE.CylinderGeometry(1, 1, 1, 16, 1, true),
    box: new THREE.BoxGeometry(1, 1, 1),
    materials: Object.fromEntries(Object.entries(KIND_COLORS).map(([kind, color]) => [kind, new THREE.MeshStandardMaterial({
      color,
      roughness: kind === 'metal' ? 0.3 : 0.62,
      metalness: kind === 'metal' ? 0.7 : 0.08,
      emissive: kind in ROLE_COLORS ? color : '#000000',
      emissiveIntensity: kind === 'primary' ? 0.38 : kind in ROLE_COLORS ? 0.22 : 0,
    })])),
  }
  return kit
}

function build(exercise) {
  const { sphere, cylinder, box, materials } = setup()
  const data = buildScene(exercise, 0.5)
  const scene = new THREE.Scene()
  const bounds = new THREE.Box3()
  const add = (geometry, kind) => {
    const mesh = new THREE.Mesh(geometry, materials[kind])
    scene.add(mesh)
    return mesh
  }
  for (const c of data.capsules) {
    const from = vec(c.a)
    const to = vec(c.b)
    const along = to.clone().sub(from)
    const tube = add(cylinder, c.kind)
    tube.position.copy(from).add(to).multiplyScalar(0.5)
    tube.scale.set(c.r, along.length(), c.r)
    tube.quaternion.setFromUnitVectors(UP, along.normalize())
    for (const end of [from, to]) {
      const cap = add(sphere, c.kind)
      cap.position.copy(end)
      cap.scale.setScalar(c.r)
    }
    if (c.kind === 'body') bounds.expandByPoint(from).expandByPoint(to)
  }
  for (const b of data.blobs) {
    const [x, y, z] = b.axes.map(vec)
    const matrix = new THREE.Matrix4().makeBasis(x, y, z)
    if (matrix.determinant() < 0) matrix.makeBasis(x.negate(), y, z)
    const mesh = add(sphere, b.kind)
    mesh.position.set(...b.c)
    mesh.quaternion.setFromRotationMatrix(matrix)
    mesh.scale.set(...b.r)
    bounds.expandByPoint(mesh.position)
  }
  for (const b of data.boxes) {
    const mesh = add(box, 'box')
    mesh.position.set(...b.at)
    mesh.scale.set(...b.size)
    mesh.rotation.x = ((b.tilt ?? 0) * Math.PI) / 180
  }
  scene.add(new THREE.HemisphereLight('#ffffff', '#1b2233', 1.35))
  const key = new THREE.DirectionalLight('#ffffff', 1.5)
  key.position.set(2, 4, 3)
  const fill = new THREE.DirectionalLight('#9db4ff', 0.8)
  fill.position.set(-3, 2, -2)
  scene.add(key, fill)
  return { scene, bounds }
}

/** A PNG data URL of the exercise at mid-movement with `muscles` highlighted. Throws without WebGL. */
export function renderStill(exercise, muscles) {
  const id = `${exercise.id}|${muscles.join()}`
  if (cache.has(id)) return cache.get(id)
  const { scene, bounds } = build({ ...exercise, primary: muscles, secondary: [], stabilizers: [] })

  const behind = muscles.filter((m) => BACK_MUSCLES.includes(m)).length > muscles.length / 2
  const azimuth = ((getMotion(exercise).view + (behind ? 180 : 0)) * Math.PI) / 180
  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 40)
  const center = bounds.getCenter(new THREE.Vector3())
  const radius = bounds.getSize(new THREE.Vector3()).length() / 2 + 0.08
  const distance = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 0.9
  // The lights follow the camera round, so the back is lit as well as the front.
  if (behind) scene.children.filter((o) => o.isDirectionalLight).forEach((l) => l.position.set(-l.position.x, l.position.y, -l.position.z))
  camera.position.set(center.x + Math.sin(azimuth) * distance, center.y + distance * 0.22, center.z + Math.cos(azimuth) * distance)
  camera.lookAt(center)

  renderer.render(scene, camera)
  const image = renderer.domElement.toDataURL('image/png')
  cache.set(id, image)
  return image
}
