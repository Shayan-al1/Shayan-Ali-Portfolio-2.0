import { CanvasTexture } from 'three'
import { jobs } from '../data/pages.js'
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
    hello: print((x) => {
      big(x, 'Say', 'hello')
    }),
  }

  /* draw again once the typeface has arrived */
  fontStyles()
    .then(() => document.fonts.load('600 100px "Funnel Display"'))
    .then(() => document.fonts.load('500 60px "Funnel Display"'))
    .then(() => {
      if (!disposed) [all.name, all.cv, all.hello].forEach((p) => p.redraw())
    })
    .catch(() => {})

  return {
    blank: all.blank.texture,
    name: all.name.texture,
    cv: all.cv.texture,
    hello: all.hello.texture,
    dispose() {
      disposed = true
      Object.values(all).forEach((p) => p.texture.dispose())
    },
  }
}
