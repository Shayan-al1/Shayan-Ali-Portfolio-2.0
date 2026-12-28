import { coverUrl } from '../data/pages.js'
import { still } from '../paper/motion.js'

/*
  The space the paper lies in. The paper itself is drawn on the canvas behind the page,
  and createPaper listens for taps and holds here.
*/
export default function Sheet({ ref, print, zoomed, hasClip, noGl }) {
  const place = 'relative col-start-1 row-start-2 desk:col-start-2 desk:row-span-2 desk:row-start-1'

  if (noGl) {
    return (
      <button ref={ref} disabled className={`${place} cursor-default`}>
        {print?.cover && (
          <img src={coverUrl(print)} alt="" className="h-full w-full object-contain" />
        )}
      </button>
    )
  }

  const invite = still
    ? 'Click the sheet to look closer.'
    : 'Click the sheet to look closer. Hold to crumple it.'
  const hintPlace = !zoomed
    ? 'absolute inset-x-0 bottom-0 max-desk:hidden shortest:hidden'
    : hasClip
      ? 'hidden'
      : 'fixed inset-x-0 bottom-2.5'

  return (
    <button
      ref={ref}
      aria-label={zoomed ? 'Step back from the sheet' : 'Look closer at the sheet'}
      className={`${place} touch-manipulation select-none [-webkit-touch-callout:none] ${
        zoomed ? "cursor-zoom-out outline-none after:fixed after:inset-0 after:content-['']" : 'cursor-zoom-in'
      }`}
    >
      <p className={`text-center text-[.875rem] text-soft ${hintPlace}`}>
        {zoomed ? 'Click anywhere to go back' : invite}
      </p>
    </button>
  )
}
