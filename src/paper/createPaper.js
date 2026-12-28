import {
  Color,
  DoubleSide,
  Euler,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { createClips } from './clips.js'
import { beside, clamp, mix, smooth, still } from './motion.js'
import { createPrints } from './prints.js'
import {
  H,
  N,
  W,
  paperFragment,
  paperVertex,
  shadowFragment,
  shadowVertex,
  wallFragment,
  wallVertex,
} from './shaders.js'

const PI = Math.PI
const FOV = 30

/*
  [pixel ratio, grid, grid, shadow samples]. Phones get a coarser grid but every pixel
  of their screen, so recordings stay sharp. A slow device steps down by itself.
*/
const TIERS = matchMedia('(pointer:coarse)').matches
  ? [
      [3, 220, 132, 18],
      [2, 180, 108, 14],
      [1.5, 150, 90, 12],
    ]
  : [
      [2, 300, 180, 30],
      [1.5, 220, 132, 18],
      [1, 150, 90, 12],
    ]

const vec = (x, y, z) => new Vector3(x, y, z)
const AXIS_X = vec(1, 0, 0)
const AXIS_Z = vec(0, 0, 1)

const bezier = (out, p, t) => {
  const u = 1 - t
  return out
    .set(0, 0, 0)
    .addScaledVector(p[0], u * u * u)
    .addScaledVector(p[1], 3 * u * u * t)
    .addScaledVector(p[2], 3 * u * t * t)
    .addScaledVector(p[3], t * t * t)
}

const sceneOf = (geometry, material) => {
  const scene = new Scene()
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  return { scene, mesh }
}

/**
 * The sheet of paper: draws it on `canvas`, in the space `slot` takes up on the page.
 * Returns null where WebGL is not available.
 *
 * onCrumple()        the visitor held the sheet until it crumpled, and let go
 * onTap()            the visitor clicked the sheet
 * onClip(hasClip)    a recording is, or is no longer, on the sheet
 * onPlayback(state)  every frame while a recording is on the sheet
 */
export function createPaper({ canvas, slot, onCrumple, onTap, onClip, onPlayback }) {
  let gl
  try {
    gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  } catch {
    return null
  }
  gl.outputColorSpace = LinearSRGBColorSpace
  gl.autoClear = false

  const listeners = new AbortController()
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: listeners.signal })

  let tier = 0
  const cam = new PerspectiveCamera(FOV, 1, 0.1, 20)
  cam.position.z = 1 / Math.tan((FOV * PI) / 360)

  /* ---------- what is printed ---------- */
  const prints = createPrints(H / W)
  const clips = createClips()
  const preload = setTimeout(() => clips.forEach((c) => c.loadCover()), 1200)

  /* page ids: `wanted` was asked for last, `shown` is on the sheet; null is the name */
  let wanted = null
  let shown = null
  let started = false
  const clip = () => clips.get(shown)
  const sheet = () => {
    if (shown === null) return [prints.name, 0]
    return clip() ? (clip().picture() ?? [prints.blank, 0]) : [prints[shown], 0]
  }

  /* ---------- paper ---------- */
  const planes = Array.from({ length: N }, () => new Vector4())
  /* opposite sides fold in first and far out, then ever closer, which packs the sheet into a ball */
  const crease = () => {
    const a0 = (Math.random() - 0.5) * 0.7
    const z0 = Math.random() < 0.5 ? 1 : -1
    planes.forEach((p, i) => {
      const early = i < 4
      const z =
        z0 *
        (i % 2 ? -1 : 1) *
        (early ? 0.3 + Math.random() * 0.25 : ((i % 3) - 1) * 0.5 + (Math.random() - 0.5) * 0.5)
      const a = a0 + (early ? [0, PI, PI / 2, -PI / 2][i] : i * 2.4) + (Math.random() - 0.5) * 0.8
      const r = Math.sqrt(1 - z * z)
      const reach = 0.17 + 0.33 * Math.pow(1 - i / (N - 1), 1.5) + Math.random() * 0.04
      p.set(r * Math.cos(a), r * Math.sin(a), z, reach)
    })
  }
  crease()

  const U = {
    P: { value: planes },
    c: { value: 0 }, // crumple, 0 flat to 1 ball
    t: { value: 0 },
    ptr: { value: vec(0, 0, 0) },
    curl: { value: 0 },
    clean: { value: 0 }, // hides creases in the full-size view
    prog: { value: 0 },
    model: { value: new Matrix4() },
    asp: { value: 1 },
    pl: { value: still ? 0 : 1 }, // paper plane, 1 folded to 0 flat
    L: { value: vec(-0.42, 0.56, 0.72) },
    taps: { value: TIERS[tier][3] },
    map: { value: prints.name },
    ratio: { value: 0 },
    soak: { value: 1 }, // colour soaking into the print
    dim: { value: 1 },
    sh: { value: null },
    bg: { value: new Color() },
    deep: { value: 0.27 },
  }
  const paperMat = new ShaderMaterial({
    uniforms: U,
    side: DoubleSide,
    vertexShader: paperVertex,
    fragmentShader: paperFragment,
  })
  const shadowMat = new ShaderMaterial({
    uniforms: U,
    side: DoubleSide,
    depthTest: false,
    depthWrite: false,
    vertexShader: shadowVertex,
    fragmentShader: shadowFragment,
  })
  const wallMat = new ShaderMaterial({
    uniforms: U,
    depthWrite: false,
    vertexShader: wallVertex,
    fragmentShader: wallFragment,
  })
  const sheetGeo = () => new PlaneGeometry(W, H, TIERS[tier][1], TIERS[tier][2])
  const wallGeo = new PlaneGeometry(14, 7)
  wallGeo.translate(0, 0, -0.4)
  const paper = sceneOf(sheetGeo(), paperMat)
  const shadow = sceneOf(paper.mesh.geometry, shadowMat)
  const wall = sceneOf(wallGeo, wallMat)
  const shadowMap = new WebGLRenderTarget(768, 512, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    depthBuffer: false,
  })
  U.sh.value = shadowMap.texture

  /* ---------- layout and theme ---------- */
  let vw = 1
  let vh = 1
  /* the height of the controls under the full-size view */
  let bar = 0
  let rect
  const size = () => {
    vw = innerWidth
    vh = innerHeight
    bar = 3.25 * parseFloat(getComputedStyle(document.documentElement).fontSize)
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, TIERS[tier][0]))
    gl.setSize(vw, vh, false)
    cam.aspect = U.asp.value = vw / vh
    cam.updateProjectionMatrix()
    rect = slot.getBoundingClientRect()
  }
  const theme = () => {
    const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number)
    U.bg.value.setRGB(r / 255, g / 255, b / 255)
    const dark = r < 128
    U.deep.value = dark ? 0.55 : beside.matches ? 0.27 : 0.13
    U.dim.value = dark ? 0.93 : 1
  }
  const slotObserver = new ResizeObserver(size)
  slotObserver.observe(slot)
  const themeObserver = new MutationObserver(theme)
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class', 'style'],
  })
  on(window, 'resize', () => {
    size()
    theme()
  })
  on(matchMedia('(prefers-color-scheme:dark)'), 'change', theme)
  size()
  theme()
  /* once more when everything is in, in case a style came late */
  on(window, 'load', () => {
    size()
    theme()
  })

  /* ---------- hand ---------- */
  /* land: flying in. leave: flying off. crush, open: changing page. hold: being crumpled by hand */
  let mode = still ? 'idle' : 'land'
  let air = 0
  let zoomed = false
  let mx = 0
  let my = 0
  let over = false
  let held = false
  let holdTimer = 0

  const drop = (released) => {
    clearTimeout(holdTimer)
    if (mode !== 'hold') return
    mode = 'open'
    if (released && U.c.value > 0.4) onCrumple()
    else held = false
  }
  on(window, 'pointermove', (e) => {
    if (e.pointerType === 'touch') return
    mx = (e.clientX / vw) * 2 - 1
    my = 1 - (e.clientY / vh) * 2
  })
  on(slot, 'pointerenter', (e) => {
    over = e.pointerType !== 'touch'
  })
  on(slot, 'pointerleave', () => {
    over = false
    drop(false)
  })
  on(slot, 'pointerdown', (e) => {
    if (e.button || still) return
    held = false
    holdTimer = setTimeout(() => {
      if (mode === 'idle' || mode === 'open') {
        held = true
        mode = 'hold'
      }
    }, 230)
  })
  on(slot, 'pointerup', () => drop(true))
  on(slot, 'pointercancel', () => drop(false))
  on(slot, 'contextmenu', (e) => e.preventDefault())
  on(slot, 'click', () => {
    if (held) held = false
    else onTap()
  })

  /* ---------- playback ---------- */
  let grabbed = false
  let resume = false
  const letGo = () => {
    if (!grabbed) return
    grabbed = false
    if (resume) clip()?.play()
    resume = false
  }
  on(window, 'pointerup', letGo)
  on(window, 'pointercancel', letGo)

  let hadClip = false
  const report = () => {
    const v = clip()?.video
    U.prog.value = v?.duration ? v.currentTime / v.duration : 0
    if (!!v !== hadClip) {
      hadClip = !!v
      onClip(hadClip)
    }
    if (v)
      onPlayback({
        progress: U.prog.value,
        time: v.currentTime,
        duration: v.duration || 0,
        playing: !v.paused || grabbed,
        grabbed,
      })
  }

  /* ---------- change what is printed ---------- */
  const swap = () => {
    shown = wanted
    clips.forEach((c, id) => {
      if (id !== shown) c.video?.pause()
    })
    U.soak.value = still || !clip() ? 1 : 0
  }

  /* ---------- frame ---------- */
  const pos = vec(0, 0, 0)
  const rot = new Euler()
  const quat = new Quaternion()
  const scl = vec(1, 1, 1)
  const flyPos = vec(0, 0, 0)
  const flyDir = vec(0, 0, 0)
  const flyQuat = new Quaternion()
  const bank = new Quaternion()
  let last = performance.now()
  let avg = 16
  let seen = 0
  let x = null
  let y
  let s
  let rx = 0
  let ry = 0
  let rz = 0
  let turn = 0
  let landing = null

  /* a phone saving battery holds every page to 30 frames a second, however little it draws */
  let capped = false
  let before = 0
  const setTier = (next) => {
    tier = next
    paper.mesh.geometry.dispose()
    paper.mesh.geometry = shadow.mesh.geometry = sheetGeo()
    U.taps.value = TIERS[tier][3]
    size()
    avg = 16
    seen = 0
  }
  const adapt = () => {
    if (capped) return
    if (before && avg > 30 && avg < 36 && avg > before * 0.93) {
      capped = true
      setTier(0)
    } else if (tier < TIERS.length - 1) {
      before = avg
      setTier(tier + 1)
    }
  }

  const tick = (dt) => {
    const ease = (k) => (still ? 1 : 1 - Math.exp(-dt * k))
    if (!still) U.t.value += dt

    /* where the sheet is between flat, crumpled and flying */
    let c = U.c.value
    if (mode === 'land' || mode === 'leave') {
      air += dt / (mode === 'land' ? 3 : 2.7)
      if (air >= 1) {
        air = 0
        if (mode === 'land') mode = wanted === shown ? 'idle' : 'crush'
        else {
          swap()
          mode = 'land'
        }
      }
    }
    if (mode === 'crush') {
      c += dt / 0.62
      if (c >= 1) {
        c = 1
        crease()
        swap()
        mode = 'open'
      }
    } else if (mode === 'open') {
      c -= dt / 1.15
      if (c <= 0) {
        c = 0
        mode = 'idle'
      }
    } else if (mode === 'hold') c += (0.8 - c) * ease(3.2)
    U.c.value = c
    if (mode !== 'crush' && c < 0.5) U.soak.value = Math.min(1, U.soak.value + dt / 1.1)
    ;[U.map.value, U.ratio.value] = sheet()
    report()
    if (shown === 'skills') prints.fade(ease(9))

    /* fit it to its place on the page, or to the window */
    const z = zoomed
    const px = 2 / vh
    const w = z ? vw : rect.width
    const h = z ? vh - bar : rect.height
    const cx = z ? vw / 2 : rect.left + rect.width / 2
    const cy = z ? (vh - bar) / 2 : rect.top + rect.height / 2 - (beside.matches ? 10 : 0)
    const side = z && vw < vh * 0.8
    U.clean.value += ((z ? 1 : 0) - U.clean.value) * ease(4)
    rz += ((side ? -PI / 2 : 0) - rz) * ease(4)
    const ts = (side ? Math.min(h / W, w / H) : Math.min(w / W, h / H)) * px * (z ? 0.92 : 0.9)
    const tx = (cx - vw / 2) * px
    const ty = (vh / 2 - cy) * px
    if (x === null) {
      x = tx
      y = ty
      s = ts
    }
    const k = ease(5)
    x += (tx - x) * k
    y += (ty - y) * k
    s += (ts - s) * k

    /* tilt after the cursor */
    const calm = z ? 0.12 : 1
    rx += ((-my * 0.13 + 0.02) * calm - rx) * ease(4)
    ry += ((mx * 0.17 - 0.07) * calm - ry) * ease(4)
    if (still) {
      rx = 0
      ry = 0
    }

    /* the spin only shows while it is a ball, and always lands face up */
    const e = c * c * (3 - 2 * c)
    if (mode === 'open') {
      if (!landing) {
        turn %= 2 * PI
        landing = [turn, Math.max(e, 0.001), turn > PI ? 2 * PI : 0]
      }
      turn = mix(landing[2], landing[0], Math.min(1, e / landing[1]))
    } else {
      landing = null
      turn += dt * e * 5 * (mode === 'hold' ? 0.25 : 1)
    }
    if (c === 0) {
      turn = 0
      landing = null
    }
    rot.set(
      rx + Math.sin(turn) * e * 0.5,
      ry + turn,
      -0.018 * (1 - e) * (1 - U.clean.value) + e * 0.5 + rz,
    )
    pos.set(x, y + e * 0.02, e * 0.12)
    quat.setFromEuler(rot)

    if (mode === 'land' || mode === 'leave') {
      const edge = U.asp.value
      const incoming = mode === 'land'
      const path = incoming
        ? [
            vec(x - 0.35 * s, 1.9, 0.7),
            vec(x - 0.85 * s, 0, 0.95),
            vec(x - 0.6 * s, y - 0.8, 0.8),
            vec(x, y, 0.42),
          ]
        : [
            vec(x, y, 0.42),
            vec(x + 0.5 * s, y - 0.3, 0.6),
            vec(Math.min(x + 1.1, edge), y - 0.55, 0.9),
            vec(edge + 1.4, 1.7, 1.1),
          ]
      const t = incoming
        ? 1 - Math.pow(1 - clamp(air / 0.72), 2)
        : Math.pow(clamp((air - 0.42) / 0.58), 1.7)
      const f = incoming ? 1 - smooth(0.5, 0.95, air) : smooth(0.12, 0.46, air)
      bezier(flyPos, path, t)
      bezier(flyDir, path, Math.min(1, t + 0.01)).sub(flyPos)
      if (t > 0.985) {
        bezier(flyDir, path, 0.99)
        flyDir.subVectors(path[3], flyDir)
      }
      bank.setFromAxisAngle(AXIS_X, -0.95 + 0.45 * Math.sin(air * 7))
      flyQuat.setFromAxisAngle(AXIS_Z, Math.atan2(flyDir.y, flyDir.x)).multiply(bank)
      pos.lerp(flyPos, f)
      quat.slerp(flyQuat, f)
      U.pl.value = incoming ? 1 - clamp((air - 0.5) / 0.46) : clamp((air - 0.1) / 0.34)
      U.curl.value *= 1 - ease(14)
    } else {
      U.pl.value = 0
      const curl = z ? 0.03 : over ? 0.23 : 0.15 + 0.015 * Math.sin(U.t.value * 0.9)
      U.curl.value = mix(U.curl.value, curl, ease(3))
    }
    scl.setScalar(s * (1 - 0.4 * U.pl.value))
    U.model.value.compose(pos, quat, scl)

    /* the sheet dips under the cursor */
    const press = mix(U.ptr.value.z, over && !still && !z ? 1 : 0, ease(5))
    U.ptr.value.set((mx * U.asp.value - x) / s, (my - y) / s, press)
    /* the light leans after the cursor, and drifts by itself where there is none */
    if (!still) {
      const L = U.L.value
      const T = U.t.value
      const follow = ease(2.5)
      L.x += (-0.42 + mx * 0.3 + 0.05 * Math.sin(T * 0.37) - L.x) * follow
      L.y += (0.56 + my * 0.2 + 0.04 * Math.sin(T * 0.29) - L.y) * follow
    }

    gl.setRenderTarget(shadowMap)
    gl.setClearColor(0, 1)
    gl.clear()
    gl.render(shadow.scene, cam)
    gl.setRenderTarget(null)
    gl.clear()
    gl.render(wall.scene, cam)
    gl.render(paper.scene, cam)
  }

  const frame = (time) => {
    raf = requestAnimationFrame(frame)
    const raw = time - last
    if (mode !== 'idle' && raw < 250) {
      avg += (raw - avg) * 0.08
      if (++seen > 60 && avg > 24) adapt()
    }
    last = time
    tick(Math.min(raw / 1000, 0.05))
  }
  let raf = requestAnimationFrame(frame)

  return {
    /* put a page on the sheet by its id, or null for the name */
    show(id) {
      wanted = id
      const next = clips.get(id)
      next?.loadCover()
      next?.start(TIERS[0][0] === 2 && tier === 0)
      if (still || !started) {
        started = true
        swap()
        return
      }
      if (mode === 'land' || mode === 'leave') return
      if (wanted !== shown) mode = 'crush'
      else if (mode === 'crush') mode = 'open'
    },
    /* keep one group of skills inked, or all of them for null */
    highlight(group) {
      prints.highlight(group)
    },
    setZoom(next) {
      zoomed = next
      const c = clip()
      if (next || !c?.video) return
      if (still) c.video.pause()
      else if (c.video.paused) c.play()
    },
    /* writing to me folds the sheet into a plane and sends it off; a fresh one flies in */
    sendOff() {
      if (still || mode !== 'idle') return
      mode = 'leave'
      air = 0
    },
    togglePlay() {
      const c = clip()
      if (!c?.video) return
      c.touched = true
      if (c.video.paused) c.play()
      else c.video.pause()
    },
    grabSeek() {
      const v = clip()?.video
      if (!v) return
      grabbed = true
      resume = !v.paused
      v.pause()
    },
    seekTo(share) {
      const c = clip()
      if (c?.video) c.seekTo(share, () => resume)
    },
    dispose() {
      cancelAnimationFrame(raf)
      clearTimeout(preload)
      clearTimeout(holdTimer)
      listeners.abort()
      slotObserver.disconnect()
      themeObserver.disconnect()
      clips.forEach((c) => c.dispose())
      prints.dispose()
      paper.mesh.geometry.dispose()
      wallGeo.dispose()
      ;[paperMat, shadowMat, wallMat].forEach((m) => m.dispose())
      shadowMap.dispose()
      gl.dispose()
    },
  }
}
