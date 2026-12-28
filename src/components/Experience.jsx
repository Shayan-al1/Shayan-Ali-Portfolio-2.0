import { facts, jobs } from '../data/pages.js'

export default function Experience({ compact, noGl }) {
  const dd = `mb-2 text-soft ${compact ? 'short:mb-[5px]' : ''}`
  return (
    <dl className={`max-w-[44ch] ${compact ? 'short:text-[.9375rem] short:leading-[1.4]' : ''}`}>
      {jobs.map((job) => (
        <div key={job.company}>
          <dt className="font-semibold">
            {`${job.company}${job.note}`}
          </dt>
          <dd className={dd}>
            {/* the dates are printed on the sheet, so they only show here when there is no sheet */}
            <span className={noGl ? '' : 'sr-only'}>{`${job.dates}. `}</span>
            {job.text}
          </dd>
        </div>
      ))}
      {facts.map(([title, text]) => (
        <div key={title}>
          <dt className="font-semibold">{title}</dt>
          <dd className={dd}>{text}</dd>
        </div>
      ))}
    </dl>
  )
}
