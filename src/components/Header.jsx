import { intro } from '../data/pages.js'

export default function Header({ homeRef, hidden, onHome }) {
  return (
    <header
      className={`relative transition-opacity duration-400 desk:static shortest:flex shortest:items-center shortest:justify-between ${hidden ? 'invisible opacity-0' : ''}`}
    >
      <h1 className="text-[1.125rem] leading-[1.3] font-semibold">
        <button ref={homeRef} onClick={onHome} className="-my-2.5 py-2.5 max-desk:min-h-11">
          Shayan Ali
        </button>
      </h1>
      <p className="mt-0.5 text-[.9375rem] text-soft desk:max-w-[31ch] desk:text-[1rem] shortest:hidden">
        {intro}
      </p>
      <a
        href="/Shayan_Ali_CV.pdf"
        download="Shayan-Ali-CV.pdf"
        className="text-link max-desk:absolute max-desk:-top-2.5 max-desk:right-0"
      >
        Download CV
      </a>
    </header>
  )
}
