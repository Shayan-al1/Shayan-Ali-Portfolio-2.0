import { useImperativeHandle, useRef, useState } from 'react'

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

/* the controls under a recording in the full-size view */
export default function PlayerBar({ ref, paper, visible, onClose }) {
  const [playing, setPlaying] = useState(true)
  const seek = useRef(null)

  /* called on every frame, so the slider is written to directly instead of through state */
  useImperativeHandle(
    ref,
    () => ({
      paint({ progress, time, duration, playing, grabbed }) {
        const el = seek.current
        if (!grabbed) el.value = progress
        el.style.setProperty('--p', `${el.value * 100}%`)
        const text = `${clock(time)} of ${clock(duration)}`
        if (el.getAttribute('aria-valuetext') !== text) el.setAttribute('aria-valuetext', text)
        setPlaying(playing)
      },
    }),
    [],
  )

  return (
    <div
      className={`fixed inset-x-0 bottom-[max(4px,env(safe-area-inset-bottom))] z-2 mx-auto w-[min(42.5rem,100%_-_40px)] items-center gap-[18px] ${visible ? 'flex' : 'hidden'}`}
    >
      <button
        className="min-h-11 min-w-[3.25rem] font-semibold"
        onClick={() => paper.current?.togglePlay()}
      >
        {playing ? 'Pause' : 'Play'}
      </button>
      <input
        ref={seek}
        type="range"
        min="0"
        max="1"
        step="any"
        defaultValue="0"
        aria-label="Position in the recording"
        className="seek h-11 flex-1"
        onPointerDown={() => paper.current?.grabSeek()}
        onChange={(e) => paper.current?.seekTo(Number(e.target.value))}
      />
      <button className="min-h-11 min-w-[3.25rem] text-right font-semibold" onClick={onClose}>
        Close
      </button>
    </div>
  )
}
