import { LinearMipmapLinearFilter, NoColorSpace, TextureLoader, VideoTexture } from 'three'
import { clipUrl, coverUrl, projects } from '../data/pages.js'
import { still } from './motion.js'

const loader = new TextureLoader()

/* the cover image and the recording of one project */
class Clip {
  cover = null
  coverRatio = 0
  video = null
  texture = null
  /* the visitor has used the controls, so show the recording even with reduced motion */
  touched = false
  #print
  #blobUrl = null
  #fetching = false
  #wanted = 0
  #disposed = false

  constructor(print) {
    this.#print = print
  }

  loadCover() {
    if (this.cover) return
    this.cover = loader.load(coverUrl(this.#print), (t) => {
      this.coverRatio = t.image.width / t.image.height
    })
    this.cover.anisotropy = 8
  }

  start(mipmaps) {
    if (!this.video) {
      const v = (this.video = document.createElement('video'))
      v.muted = v.loop = v.playsInline = true
      v.preload = 'auto'
      v.src = clipUrl(this.#print)
      this.texture = new VideoTexture(v)
      this.texture.colorSpace = NoColorSpace
      this.texture.anisotropy = 8
      if (mipmaps) {
        this.texture.generateMipmaps = true
        this.texture.minFilter = LinearMipmapLinearFilter
      }
    }
    if (!still) this.play()
  }

  play() {
    this.video?.play().catch(() => {})
  }

  /* [texture, aspect ratio] of the best picture there is right now, or null */
  picture() {
    const v = this.video
    if ((!still || this.touched) && v && this.texture.version > 0 && v.readyState >= 2)
      return [this.texture, v.videoWidth / v.videoHeight]
    return this.coverRatio ? [this.cover, this.coverRatio] : null
  }

  /* where the server can't jump inside a file, fetch the whole clip once and jump in that */
  async seekTo(share, shouldResume) {
    const v = this.video
    const time = share * (v.duration || 0)
    this.touched = true
    this.#wanted = time
    const s = v.seekable
    const end = s.length ? s.end(s.length - 1) : 0
    if (this.#blobUrl || (end >= time && end > 1)) {
      v.currentTime = time
      return
    }
    if (this.#fetching) return
    this.#fetching = true
    try {
      const url = URL.createObjectURL(await (await fetch(v.src)).blob())
      if (this.#disposed) {
        URL.revokeObjectURL(url)
        return
      }
      this.#blobUrl = url
      const wasPaused = v.paused
      v.src = url
      await new Promise((done) => v.addEventListener('loadedmetadata', done, { once: true }))
      v.currentTime = this.#wanted
      if (!wasPaused || shouldResume()) this.play()
    } catch {
      /* offline: stay where we are */
    }
    this.#fetching = false
  }

  dispose() {
    this.#disposed = true
    this.cover?.dispose()
    this.texture?.dispose()
    if (this.video) {
      this.video.pause()
      this.video.removeAttribute('src')
      this.video.load()
    }
    if (this.#blobUrl) URL.revokeObjectURL(this.#blobUrl)
  }
}

export const createClips = () =>
  new Map(projects.flatMap((p) => (p.old ? [p, p.old] : [p])).map((p) => [p.id, new Clip(p)]))
