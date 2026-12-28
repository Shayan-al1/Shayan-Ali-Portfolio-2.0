import { printsOf } from '../data/pages.js'
import ExternalLink from './ExternalLink.jsx'

export default function Project({ project, version, noGl, onWatch, onVersion }) {
  const shown = printsOf(project)[version]
  return (
    <>
      <p className="max-w-[44ch]">{project.apps ? project.text : shown.text}</p>
      <p className="max-w-[44ch] text-soft">{project.apps ? project.role : shown.role}</p>
      {project.apps && (
        <>
          <div role="group" aria-label="Choose an app" className="flex flex-wrap gap-x-5">
            {project.apps.map((app, i) => (
              <button
                key={app.id}
                aria-pressed={i === version}
                onClick={() => onVersion(i)}
                className={`min-h-11 min-w-11 font-semibold transition-opacity duration-300 ${
                  i === version ? '' : 'opacity-62 hover:opacity-100'
                }`}
              >
                <span
                  className={`border-b-2 pb-0.5 ${i === version ? 'border-current' : 'border-transparent'}`}
                >
                  {app.name}
                </span>
              </button>
            ))}
          </div>
          <p aria-live="polite" className="max-w-[44ch]">
            {shown.text}
          </p>
        </>
      )}
      <div className="flex flex-wrap gap-x-4 pb-2">
        {!noGl && (
          <button className="text-link" onClick={onWatch}>
            Watch full size
          </button>
        )}
        {project.old && (
          <button className="text-link" onClick={() => onVersion(version ? 0 : 1)}>
            {version ? 'Back to version 2.0' : 'See the old version'}
          </button>
        )}
        {shown.links.map(([label, url]) => (
          <ExternalLink key={url} href={url}>
            {label}
          </ExternalLink>
        ))}
      </div>
    </>
  )
}
