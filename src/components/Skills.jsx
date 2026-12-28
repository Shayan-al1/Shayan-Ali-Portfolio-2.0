import { useEffect, useState } from 'react'
import { skills } from '../data/pages.js'

/* picking a group keeps its words inked on the sheet while the others fade */
export default function Skills({ isOpen, compact, noGl, onHighlight }) {
  const [picked, setPicked] = useState(null)
  const [hovered, setHovered] = useState(null)
  const active = isOpen ? (hovered ?? picked) : null

  useEffect(() => onHighlight(active), [active, onHighlight])
  useEffect(() => {
    if (!isOpen) setPicked(null)
  }, [isOpen])

  return (
    <ul
      className={`max-w-[44ch] pb-2 ${compact ? 'short:text-[.9375rem] short:leading-[1.4]' : ''}`}
      onPointerLeave={() => setHovered(null)}
    >
      {skills.map(({ title, text }, i) => {
        const content = (
          <>
            <span className="block font-semibold">{title}</span>
            <span className="block text-soft">{text}</span>
          </>
        )
        return (
          <li key={title}>
            {noGl ? (
              <div className="py-1">{content}</div>
            ) : (
              <button
                aria-pressed={picked === i}
                onClick={() => setPicked(picked === i ? null : i)}
                onPointerEnter={(e) => e.pointerType !== 'touch' && setHovered(i)}
                className={`block min-h-11 w-full py-1 transition-opacity duration-300 ${
                  active !== null && active !== i ? 'opacity-62' : ''
                }`}
              >
                {content}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
