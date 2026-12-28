import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import PageList from './components/PageList.jsx'
import PlayerBar from './components/PlayerBar.jsx'
import Sheet from './components/Sheet.jsx'
import { pages, printsOf } from './data/pages.js'
import { createPaper } from './paper/createPaper.js'

/* -1 is the front of the sheet, with the name on it */
const HOME = -1
const pageFromHash = () => pages.findIndex((p) => `#${p.id}` === location.hash)

export default function App() {
  const [view, setView] = useState(() => ({ page: pageFromHash(), version: 0 }))
  const [zoomed, setZoomed] = useState(false)
  const [hasClip, setHasClip] = useState(false)
  const [noGl, setNoGl] = useState(false)

  const canvas = useRef(null)
  const slot = useRef(null)
  const home = useRef(null)
  const list = useRef(null)
  const player = useRef(null)
  const paper = useRef(null)
  /* the live values, for handlers that fire between renders */
  const page = useRef(view.page)
  const zoom = useRef(false)

  const current = pages[view.page] ?? null
  const print = current && printsOf(current)[view.version]

  const select = useCallback((next, updateHash = true) => {
    if (next === page.current) next = HOME
    page.current = next
    setView({ page: next, version: 0 })
    if (updateHash) {
      try {
        history.replaceState(null, '', `#${pages[next]?.id ?? 'top'}`)
      } catch {
        /* some embedded views refuse history changes */
      }
    }
  }, [])

  /* the arrow keys and the crumple go round every page and the front */
  const step = useCallback(
    (by) => {
      const stops = pages.length + 1
      select(((page.current + 1 + by + stops) % stops) - 1)
    },
    [select],
  )

  const changeZoom = useCallback((next) => {
    if (next) slot.current.focus({ preventScroll: true })
    zoom.current = next
    setZoomed(next)
  }, [])

  const highlight = useCallback((group) => paper.current?.highlight(group), [])

  useEffect(() => {
    const made = createPaper({
      canvas: canvas.current,
      slot: slot.current,
      onCrumple: () => step(1),
      onTap: () => changeZoom(!zoom.current),
      onClip: setHasClip,
      onPlayback: (state) => player.current?.paint(state),
    })
    if (!made) {
      setNoGl(true)
      return
    }
    paper.current = made
    return () => {
      paper.current = null
      made.dispose()
    }
  }, [step, changeZoom])

  /* these two run after the paper exists, because effects run in order */
  const printId = print?.id ?? null
  useEffect(() => paper.current?.show(printId), [printId])
  useEffect(() => paper.current?.setZoom(zoomed), [zoomed])

  useEffect(() => {
    const onHash = () => {
      const next = pageFromHash()
      if (next !== page.current) select(next, false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') changeZoom(false)
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.type === 'range') return
      const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (!by) return
      e.preventDefault()
      step(by)
      if (list.current.contains(document.activeElement)) {
        const row = list.current.children[page.current]?.firstElementChild
        ;(row ?? home.current).focus({ preventScroll: true })
      }
    }
    addEventListener('hashchange', onHash)
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('hashchange', onHash)
      removeEventListener('keydown', onKey)
    }
  }, [select, step, changeZoom])

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className="fixed inset-0 h-full w-full" />
      <main className="relative grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(150px,1fr)_minmax(0,auto)] gap-2 px-5 pt-4 pb-3 desk:grid-cols-[minmax(min(18.75rem,42vw),27vw)_minmax(0,1fr)] desk:grid-rows-[auto_minmax(0,1fr)] desk:gap-x-[2vw] desk:gap-y-[clamp(14px,3.4vh,36px)] desk:px-[clamp(20px,3.2vw,56px)] desk:py-[clamp(18px,4vh,44px)]">
        <Header homeRef={home} hidden={zoomed} onHome={() => select(HOME)} />
        <PageList
          ref={list}
          open={view.page}
          version={view.version}
          hidden={zoomed}
          noGl={noGl}
          onSelect={select}
          onWatch={() => changeZoom(true)}
          onVersion={(version) => setView((v) => ({ ...v, version }))}
          onEmail={() => paper.current?.sendOff()}
          onHighlight={highlight}
        />
        <Sheet ref={slot} print={print} zoomed={zoomed} hasClip={hasClip} noGl={noGl} />
        <PlayerBar
          ref={player}
          paper={paper}
          visible={zoomed && hasClip}
          onClose={() => {
            changeZoom(false)
            slot.current.focus({ preventScroll: true })
          }}
        />
      </main>
    </>
  )
}
