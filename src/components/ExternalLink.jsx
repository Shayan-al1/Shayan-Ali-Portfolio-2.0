export default function ExternalLink({ href, children }) {
  return (
    <a className="text-link" href={href} target="_blank" rel="noopener">
      {children}
    </a>
  )
}
