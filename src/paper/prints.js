import { CanvasTexture } from 'three'
import { jobs, skills } from '../data/pages.js'
import { fontStyles } from '../styles.js'

/* the pages that are typeset on the sheet instead of showing a recording */
const INK = '#161717'

export function createPrints(ratio) {
  const CW = 2048
  const CH = Math.round(CW * ratio)
  let disposed = false

  const print = (draw) => {
    const canvas = document.createElement('canvas')
    canvas.width = CW
    canvas.height = CH
    const x = canvas.getContext('2d')
    const texture = new CanvasTexture(canvas)
    texture.anisotropy = 8
    const redraw = () => {
      x.fillStyle = '#fff'
      x.fillRect(0, 0, CW, CH)
      x.fillStyle = INK
      x.textBaseline = 'alphabetic'
      draw(x)
      texture.needsUpdate = true
    }
    redraw()
    return { texture, redraw }
  }

  const face = (x, weight, size) => {
    x.font = `${weight} ${size}px "Funnel Display",system-ui,sans-serif`
  }

  /* two words as large as the sheet allows; returns the width of the second */
  const big = (x, a, b) => {
    x.letterSpacing = '-14px'
    face(x, 600, 100)
    let s = (100 * (CW - 190)) / Math.max(x.measureText(a).width, x.measureText(b).width)
    face(x, 600, s)
    s = Math.min((s * (CW - 190)) / x.measureText(a).width, 620)
    face(x, 600, s)
    x.fillText(a, 80, s * 0.86)
    x.fillText(b, 80, CH - 100)
    const w = x.measureText(b).width
    x.letterSpacing = '0px'
    return w
  }

  /* every line of skills, with how strongly it is inked */
  const lines = skills.flatMap(({ print }, group) => print.map((text) => ({ text, group, ink: 1 })))
  let marked = null
  const CAP = 0.7

  const all = {
    blank: print(() => {}),
    name: print((x) => {
      const w = big(x, 'Shayan', 'Ali')
      face(x, 500, 62)
      x.fillText('My whole portfolio is', w + 190, CH - 178)
      x.fillText('this one sheet of paper.', w + 190, CH - 100)
    }),
    cv: print((x) => {
      x.letterSpacing = '-3px'
      jobs.forEach((job, i) => {
        const y = 130 + i * 365
        x.fillRect(90, y - 34, CW - 180, 5)
        face(x, 600, 150)
        x.fillText(job.company, 86, y + 130)
        face(x, 500, 74)
        x.fillText(job.dates, 90, y + 232)
      })
      x.letterSpacing = '0px'
    }),
    skills: print((x) => {
      const top = 78
      lines.forEach((line) => {
        x.letterSpacing = '0px'
        face(x, 600, 100)
        /* 3% tighter than the typeface's own spacing */
        line.size = (100 * (CW - 160)) / (x.measureText(line.text).width - 3 * (line.text.length - 1))
      })
      const caps = lines.reduce((sum, line) => sum + line.size * CAP, 0)
      const gap = (CH - top * 2 - 20 - caps) / (lines.length - 1)
      let y = top
      lines.forEach(({ text, size, ink }) => {
        y += size * CAP
        face(x, 600, size)
        x.letterSpacing = `${-0.03 * size}px`
        x.globalAlpha = ink
        x.fillText(text, 80 - size * 0.04, y)
        y += gap
      })
      x.globalAlpha = 1
      x.letterSpacing = '0px'
    }),
    hello: print((x) => {
      big(x, 'Say', 'hello')
    }),
  }

  /* draw again once the typeface has arrived */
  fontStyles()
    .then(() => document.fonts.load('600 100px "Funnel Display"'))
    .then(() => document.fonts.load('500 60px "Funnel Display"'))
    .then(() => {
      if (!disposed) [all.name, all.skills, all.cv, all.hello].forEach((p) => p.redraw())
    })
    .catch(() => {})

  return {
    blank: all.blank.texture,
    name: all.name.texture,
    cv: all.cv.texture,
    skills: all.skills.texture,
    hello: all.hello.texture,
    highlight(group) {
      marked = group
    },
    /* move the ink towards the marked group; draws only while something changes */
    fade(k) {
      let moved = false
      lines.forEach((line) => {
        const to = marked === null || marked === line.group ? 1 : 0.13
        if (line.ink === to) return
        line.ink += (to - line.ink) * k
        if (Math.abs(to - line.ink) < 0.01) line.ink = to
        moved = true
      })
      if (moved) all.skills.redraw()
    },
    dispose() {
      disposed = true
      Object.values(all).forEach((p) => p.texture.dispose())
    },
  }
}
