import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  LineSegments,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'

const density = 2
const limit = 400 * density
const maxLinks = 3
const lineVertices = limit * maxLinks
const pointSize = { value: 1 }
const pointVertex = `
  attribute float power;
  varying float intensity;
  uniform float pixelRatio;
  void main(){
    intensity = power;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_PointSize = (7.5 + power * 6.) * pixelRatio;
  }`
const pointFragment = `
  varying float intensity;
  void main(){
    float d = length(gl_PointCoord - .5);
    float core = 1. - smoothstep(.075, .15, d);
    float glow = pow(max(0.,1. - 2. * d), 3.);
    vec3 color = mix(vec3(.08,.40,1.), vec3(.56,.88,1.),core);
    gl_FragColor = vec4(color, (core + .58 * glow) * intensity);
  }`
const lineVertex = `
  attribute float power;
  varying float intensity;
  void main(){
    intensity = power;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`
const lineFragment = `
  varying float intensity;
  void main(){ gl_FragColor = vec4(.21,.56,1.,intensity); }`

function layer(
  count: number,
  vertexShader: string,
  fragmentShader: string,
  isPoint = false,
) {
  const geometry = new BufferGeometry()
  const position = new BufferAttribute(new Float32Array(count * 3), 3)
  const power = new BufferAttribute(new Float32Array(count), 1)
  geometry.setAttribute('position', position)
  geometry.setAttribute('power', power)
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { pixelRatio: pointSize },
    blending: AdditiveBlending,
  })
  const object = isPoint
    ? new Points(geometry, material)
    : new LineSegments(geometry, material)
  object.frustumCulled = false
  return {
    object,
    position,
    power,
    commit(size: number) {
      geometry.setDrawRange(0, size)
      position.needsUpdate = power.needsUpdate = true
    },
  }
}

export function createNetwork(host: HTMLElement) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) return
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  })
  const scene = new Scene()
  const camera = new OrthographicCamera(0, 1, 0, 1, 0.1, 10)
  camera.position.z = 2
  const dots = layer(limit, pointVertex, pointFragment, true)
  const lines = layer(lineVertices, lineVertex, lineFragment)
  scene.add(lines.object, dots.object)
  host.append(canvas)
  let w = 1,
    h = 1,
    count = 0,
    reach = 0,
    join = 0
  let last = 0,
    frame = 0,
    paused = false
  let cursor: { x: number; y: number; id: number } | null = null
  let seed = 139
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const nodes = Array.from({ length: limit }, () => {
    const x = random(),
      y = random(),
      angle = random() * Math.PI * 2,
      speed = 7 + random() * 14
    return {
      x,
      y,
      baseX: x,
      baseY: y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      brightness: 0.48 + 0.48 * random(),
      pull: 0,
      links: 0,
    }
  })
  function resize() {
    const width = host.clientWidth,
      height = host.clientHeight
    if (!width || !height) return
    for (const p of nodes) {
      p.x *= width / w
      p.baseX *= width / w
      p.y *= height / h
      p.baseY *= height / h
    }
    w = width
    h = height
    const narrow = w < 650
    count = Math.min(
      limit,
      density * Math.ceil((w * h) / (narrow ? 3500 : 4650)),
    )
    reach = narrow ? 140 : 185
    join = narrow ? 65 : 82
    camera.right = w
    camera.bottom = h
    camera.updateProjectionMatrix()
    pointSize.value = Math.min(devicePixelRatio, 2)
    renderer.setPixelRatio(pointSize.value)
    renderer.setSize(w, h)
    draw(0)
  }
  // 自由漂浮与屏幕上的实际位置分开保存，移开指针后粒子自然回到各自的轨迹。
  function draw(dt: number) {
    for (let i = 0; i < count; i++) {
      const p = nodes[i]
      p.baseX += p.dx * dt
      p.baseY += p.dy * dt
      if (p.baseX < 0 || p.baseX > w) p.dx *= -1
      if (p.baseY < 0 || p.baseY > h) p.dy *= -1
      const dx = cursor ? cursor.x - p.baseX : 0,
        dy = cursor ? cursor.y - p.baseY : 0
      const strength = cursor
        ? Math.min(
            1,
            Math.max(0, (reach - Math.hypot(dx, dy)) / (reach * 0.39)),
          )
        : 0
      // 指针停稳后，1-exp(-3.75*0.8) 约等于 95%，不依赖显示帧率。
      const easing = 1 - Math.exp(-dt * (strength ? 3.75 : 3.6))
      p.x += (p.baseX + 0.64 * dx * strength - p.x) * easing
      p.y += (p.baseY + 0.64 * dy * strength - p.y) * easing
      p.pull += (strength - p.pull) * easing
      p.links = 0
      dots.position.setXYZ(i, p.x, p.y, 0)
      dots.power.setX(i, p.brightness + p.pull * 0.38)
    }
    // 优先连接最近的点，每点最多三条线，防止指针附近出现一团高亮线网。
    const edges: [number, number, number][] = []
    // 网格边长等于连线距离。只检查本格和相邻八格中已处理的点，避免对全部粒子两两比较。
    const stride = Math.ceil(w / join) + 4
    const cells = new Map<number, number[]>()
    for (let i = 0; i < count; i++) {
      const a = nodes[i]
      const key = Math.floor(a.y / join) * stride + Math.floor(a.x / join)
      for (let row = -1; row <= 1; row++) {
        for (let col = -1; col <= 1; col++) {
          const neighbors = cells.get(key + row * stride + col)
          if (!neighbors) continue
          for (const j of neighbors) {
            const b = nodes[j],
              dx = a.x - b.x,
              dy = a.y - b.y
            const d = dx * dx + dy * dy
            if (d < join * join) edges.push([d, i, j])
          }
        }
      }
      const bucket = cells.get(key)
      if (bucket) bucket.push(i)
      else cells.set(key, [i])
    }
    let n = 0
    for (const [d, i, j] of edges.sort((a, b) => a[0] - b[0])) {
      const a = nodes[i],
        b = nodes[j]
      if (a.links >= maxLinks || b.links >= maxLinks) continue
      a.links++
      b.links++
      const alpha =
        (1 - Math.sqrt(d) / join) * (0.47 + 0.18 * (a.pull + b.pull))
      lines.position.setXYZ(n, a.x, a.y, 0)
      lines.power.setX(n++, alpha)
      lines.position.setXYZ(n, b.x, b.y, 0)
      lines.power.setX(n++, alpha)
    }
    dots.commit(count)
    lines.commit(n)
    renderer.render(scene, camera)
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    if (now - last < 1000 / (cursor ? 60 : 36) - 1) return
    draw(Math.min((now - last) / 1000, 0.06))
    last = now
  }
  function schedule() {
    cancelAnimationFrame(frame)
    if (!paused && !document.hidden && !context!.isContextLost()) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function track(e: PointerEvent) {
    if (e.isPrimary && !paused && (e.pointerType === 'mouse' || e.buttons))
      cursor = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  function release(e: PointerEvent) {
    if (cursor?.id === e.pointerId) cursor = null
  }
  // 在窗口上被动观察指针，浏览器接管滑动手势时会发送 pointercancel。
  window.addEventListener('pointermove', track, { passive: true })
  window.addEventListener('pointerdown', track, { passive: true })
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') release(e)
  })
  window.addEventListener('pointercancel', release)
  document.documentElement.addEventListener('pointerleave', release)
  window.addEventListener('blur', () => (cursor = null))
  document.addEventListener('visibilitychange', schedule)
  canvas.addEventListener('webglcontextlost', () => cancelAnimationFrame(frame))
  canvas.addEventListener('webglcontextrestored', schedule)
  resize()
  new ResizeObserver(resize).observe(host)
  schedule()
  return {
    pause(value: boolean) {
      paused = value
      cursor = null
      schedule()
    },
  }
}
