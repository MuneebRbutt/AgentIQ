// The 3D picture of a call on the landing page (ADR-0018): a sphere of points is the
// caller's voice, rippling while someone speaks, and four specialists circle it. The ones
// at work light up and are joined to the voice. Loaded only on the landing page.
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Line,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'

export type SceneState = { speaking: boolean; working: boolean[] }

const COLOURS = ['#5b8cff', '#b692f6', '#fdb022', '#32d583'] // booking, answers, mood, follow-up
const POINTS = 2600

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uLoud;
  uniform float uSize;
  varying float vDepth;
  varying float vHeight;
  void main() {
    vec3 p = position;
    float ripple = sin(p.y * 5.0 + uTime * 6.0) * sin(p.x * 4.0 + uTime * 4.0);
    float breath = 0.02 * sin(uTime * 2.0 + p.z * 6.0);
    p *= 1.0 + uLoud * ripple + breath;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vHeight = position.y;
    vDepth = smoothstep(-6.4, -4.0, view.z);
    gl_PointSize = uSize * (5.2 / -view.z);
    gl_Position = projectionMatrix * view;
  }
`
const FRAGMENT = /* glsl */ `
  varying float vDepth;
  varying float vHeight;
  void main() {
    float edge = smoothstep(0.5, 0.35, length(gl_PointCoord - 0.5));
    vec3 low = vec3(0.31, 0.82, 1.0);
    vec3 mid = vec3(0.36, 0.55, 1.0);
    vec3 high = vec3(0.55, 0.48, 1.0);
    vec3 colour = mix(mix(low, mid, smoothstep(-0.7, 0.0, vHeight)), high, smoothstep(0.0, 0.7, vHeight));
    gl_FragColor = vec4(colour, edge * (0.16 + 0.84 * vDepth));
  }
`

/** Points spread evenly over a sphere (a Fibonacci spiral). */
function spherePoints(count: number): number[] {
  const points: number[] = []
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2
    const radius = Math.sqrt(1 - y * y)
    const angle = i * 2.399963
    points.push(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
  }
  return points
}

/** Draws into `canvas` until the returned function is called. `labels` are moved to sit
 *  under their specialist. With `still` one picture is drawn and nothing moves. */
export function startCallScene(canvas: HTMLCanvasElement, labels: HTMLElement[], read: () => SceneState, still: boolean): () => void {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  const scene = new Scene()
  const camera = new PerspectiveCamera(34, 1, 0.1, 50)
  camera.position.z = 5.2

  const voiceShape = new BufferGeometry()
  voiceShape.setAttribute('position', new Float32BufferAttribute(spherePoints(POINTS), 3))
  const voiceLook = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uTime: { value: 0 }, uLoud: { value: 0.06 }, uSize: { value: 3 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const voice = new Points(voiceShape, voiceLook)
  voice.scale.setScalar(0.84)

  const ball = new SphereGeometry(1, 24, 24)
  const specialists = COLOURS.map((colour) => {
    const core = new Mesh(ball, new MeshBasicMaterial({ color: new Color(colour), transparent: true }))
    const glow = new Mesh(ball, new MeshBasicMaterial({ color: new Color(colour), transparent: true, opacity: 0, depthWrite: false }))
    const beamShape = new BufferGeometry().setFromPoints([new Vector3(), new Vector3()])
    const beam = new Line(beamShape, new LineDashedMaterial({ color: new Color(colour), transparent: true, opacity: 0, dashSize: 0.07, gapSize: 0.08 }))
    return { core, glow, beam, on: 0 }
  })

  const world = new Group()
  world.add(voice, ...specialists.flatMap(({ core, glow, beam }) => [core, glow, beam]))
  scene.add(world)

  let width = 0
  let height = 0
  function fit() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const density = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(density)
    renderer.setSize(width, height, false)
    voiceLook.uniforms.uSize.value = 3 * density
    camera.aspect = width / height
    // Keep the specialists inside a narrow (phone) picture.
    camera.position.z = 5.2 * Math.max(1, 1.28 / camera.aspect)
    camera.updateProjectionMatrix()
  }

  const pointer = { x: 0, y: 0 }
  function onPointer(event: PointerEvent) {
    pointer.x = event.clientX / window.innerWidth - 0.5
    pointer.y = event.clientY / window.innerHeight - 0.5
  }

  const place = new Vector3()
  let loud = 0.06
  function draw(time: number) {
    const { speaking, working } = read()
    loud += ((speaking ? 0.2 : 0.06) - loud) * 0.08
    voiceLook.uniforms.uTime.value = time
    voiceLook.uniforms.uLoud.value = loud
    voice.rotation.y = time * 0.35
    world.rotation.y += (pointer.x * 0.7 - world.rotation.y) * 0.06
    world.rotation.x += (0.18 + pointer.y * 0.4 - world.rotation.x) * 0.06

    specialists.forEach((specialist, index) => {
      const angle = time * 0.3 + (index * Math.PI) / 2 + 0.6
      place.set(Math.cos(angle) * 1.55, Math.sin(angle) * 0.62, Math.sin(angle) * 0.95)
      specialist.on += ((working[index] ? 1 : 0) - specialist.on) * (still ? 1 : 0.12)
      const { core, glow, beam, on } = specialist
      core.position.copy(place)
      core.scale.setScalar(0.05 + on * 0.035)
      core.material.opacity = 0.65 + 0.35 * on
      glow.position.copy(place)
      glow.scale.setScalar(0.16)
      glow.material.opacity = 0.26 * on
      const ends = beam.geometry.getAttribute('position')
      // The dashes run outwards from the voice: work being handed over.
      const run = still ? 0 : (time * 0.5) % 0.15
      ends.setXYZ(0, place.x * run, place.y * run, place.z * run)
      ends.setXYZ(1, place.x, place.y, place.z)
      ends.needsUpdate = true
      beam.computeLineDistances()
      beam.material.opacity = 0.9 * on

      const label = labels[index]
      if (!label) return
      const spot = place.clone().applyMatrix4(world.matrixWorld).project(camera)
      label.style.transform = `translate(-50%, 0) translate(${((spot.x + 1) / 2) * width}px, ${((1 - spot.y) / 2) * height + 14}px)`
      label.style.opacity = String(0.7 + 0.3 * on)
    })
    renderer.render(scene, camera)
  }

  let frame = 0
  let visible = true
  function loop(ms: number) {
    draw(ms / 1000)
    if (visible) frame = requestAnimationFrame(loop)
  }
  const size = new ResizeObserver(() => {
    fit()
    if (still) draw(2)
  })
  // Off screen, nothing is drawn.
  const seen = new IntersectionObserver(([entry]) => {
    const now = entry.isIntersecting
    if (now && !visible && !still) {
      visible = true
      frame = requestAnimationFrame(loop)
    }
    visible = now
  })

  fit()
  size.observe(canvas)
  if (still) {
    world.rotation.x = 0.18
    world.updateMatrixWorld()
    draw(2)
  } else {
    seen.observe(canvas)
    window.addEventListener('pointermove', onPointer)
    frame = requestAnimationFrame(loop)
  }

  return () => {
    visible = false
    cancelAnimationFrame(frame)
    size.disconnect()
    seen.disconnect()
    window.removeEventListener('pointermove', onPointer)
    voiceShape.dispose()
    voiceLook.dispose()
    ball.dispose()
    for (const { core, glow, beam } of specialists) {
      core.material.dispose()
      glow.material.dispose()
      beam.geometry.dispose()
      beam.material.dispose()
    }
    renderer.dispose()
  }
}
