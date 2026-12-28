import { useEffect, useRef, useState } from 'react'
import { mail } from '../data/pages.js'
import ExternalLink from './ExternalLink.jsx'

export default function Contact({ onEmail }) {
  const [label, setLabel] = useState('Copy email')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    let result = 'Copied'
    try {
      await navigator.clipboard.writeText(mail)
    } catch {
      result = 'Select it above'
    }
    setLabel(result)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setLabel('Copy email'), 2000)
  }

  return (
    <>
      <p className="max-w-[44ch]">I’m open to freelance work and full-time roles.</p>
      <p className="max-w-[44ch] text-soft">{mail}</p>
      <div className="flex flex-wrap gap-x-4 pb-2">
        <a className="text-link" href={`mailto:${mail}`} onClick={onEmail}>
          Email me
        </a>
        <button className="text-link" onClick={copy}>
          {label}
        </button>
        <ExternalLink href="https://linkedin.com/in/shayan-ali88">LinkedIn</ExternalLink>
        <ExternalLink href="https://github.com/Shayan-al1">GitHub</ExternalLink>
      </div>
    </>
  )
}
