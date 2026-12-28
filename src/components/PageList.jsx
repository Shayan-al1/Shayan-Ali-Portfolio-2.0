import { useEffect, useRef, useState } from 'react'
import { pages } from '../data/pages.js'
import { still } from '../paper/motion.js'
import Contact from './Contact.jsx'
import Experience from './Experience.jsx'
import Project from './Project.jsx'
import Skills from './Skills.jsx'

export default function PageList({
  ref,
  open,
  old,
  hidden,
  noGl,
  onSelect,
  onWatch,
  onSwitchVersion,
  onEmail,
  onHighlight,
}) {
  const rows = useRef([])
  const anyOpen = open >= 0
  /* there is more of the list below, so its last lines fade out */
  const [more, setMore] = useState(false)

  useEffect(() => {
    const el = ref.current
    const check = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 8)
    const observer = new ResizeObserver(check)
    observer.observe(el)
    rows.current.forEach((row) => observer.observe(row))
    el.addEventListener('scroll', check, { passive: true })
    return () => {
      observer.disconnect()
      el.removeEventListener('scroll', check)
    }
  }, [ref])

  /* once the row has unfolded, bring all of it into view */
  useEffect(() => {
    if (open < 0) return
    const timer = setTimeout(
      () => rows.current[open]?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }),
      620,
    )
    return () => clearTimeout(timer)
  }, [open])

  const body = (page, isOpen) => {
    if (page.id === 'skills')
      return <Skills isOpen={isOpen} compact={anyOpen} noGl={noGl} onHighlight={onHighlight} />
    if (page.id === 'cv') return <Experience compact={anyOpen} noGl={noGl} />
    if (page.id === 'hello') return <Contact onEmail={onEmail} />
    return (
      <Project
        project={page}
        old={isOpen && old}
        noGl={noGl}
        onWatch={onWatch}
        onSwitchVersion={onSwitchVersion}
      />
    )
  }

  return (
    <ul
      ref={ref}
      className={`relative max-h-[min(58svh,calc(100svh-306px))] [scrollbar-width:none] self-start overflow-auto transition-opacity duration-400 desk:max-h-full desk:self-end shorter:[scrollbar-width:thin] [&::-webkit-scrollbar]:hidden [&_:focus-visible]:-outline-offset-2 ${more ? 'mask-b-from-[calc(100%-3rem)]' : ''} ${hidden ? 'invisible opacity-0' : ''}`}
    >
      {pages.map((page, i) => {
        const isOpen = i === open
        return (
          <li
            key={page.id}
            ref={(el) => {
              rows.current[i] = el
            }}
            className={`scroll-mb-12 ${page.gap ? 'mt-1.5 desk:mt-[clamp(8px,2vh,20px)]' : ''}`}
          >
            <button
              aria-expanded={isOpen}
              aria-controls={`fold-${page.id}`}
              onClick={() => onSelect(i)}
              className={`block min-h-11 w-full py-[clamp(3px,.6vh,7px)] text-[1.5rem] leading-[1.1] font-medium tracking-[-.02em] transition-opacity duration-300 desk:text-[clamp(1.5625rem,min(2.3vw,4.3vh),2.25rem)] short:[transition:opacity_.3s,font-size_.5s,min-height_.5s] ${
                anyOpen && !isOpen
                  ? 'opacity-62 hover:opacity-100 short:min-h-8 short:text-[1.25rem] shorter:min-h-6.5 shorter:text-[1.0625rem] pointer-coarse:min-h-11!'
                  : ''
              }`}
            >
              {page.name}
            </button>
            <div
              id={`fold-${page.id}`}
              className={`grid transition-[grid-template-rows,visibility] duration-600 ease-fold ${
                isOpen ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
              }`}
            >
              <div className="relative overflow-hidden">{body(page, isOpen)}</div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
