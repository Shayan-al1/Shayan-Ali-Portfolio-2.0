import ExternalLink from './ExternalLink.jsx'

export default function Project({ project, old, noGl, onWatch, onSwitchVersion }) {
  const version = old ? project.old : project
  return (
    <>
      <p className="max-w-[44ch]">{version.text}</p>
      <p className="max-w-[44ch] text-soft">{version.role}</p>
      <div className="flex flex-wrap gap-x-4 pb-2">
        {!noGl && (
          <button className="text-link" onClick={onWatch}>
            Watch full size
          </button>
        )}
        {project.old && (
          <button className="text-link" onClick={onSwitchVersion}>
            {old ? 'Back to version 2.0' : 'See the old version'}
          </button>
        )}
        {version.links.map(([label, url]) => (
          <ExternalLink key={url} href={url}>
            {label}
          </ExternalLink>
        ))}
      </div>
    </>
  )
}
