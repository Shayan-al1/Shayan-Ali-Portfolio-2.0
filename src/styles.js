const settled = (link) =>
  link.sheet
    ? Promise.resolve()
    : new Promise((done) => {
        link.addEventListener('load', done, { once: true })
        link.addEventListener('error', done, { once: true })
      })

const links = (own) =>
  [...document.querySelectorAll('link[rel="stylesheet"]')].filter(
    (link) => (new URL(link.href).origin === location.origin) === own,
  )

/*
  Safari can run the script before the stylesheets have arrived, and the paper reads
  its colours and its place on the page from them. The time limit is there so that
  a stylesheet that never answers can't keep the page blank.
*/
export const pageStyles = () =>
  Promise.race([
    Promise.all(links(true).map(settled)),
    new Promise((done) => setTimeout(done, 4000)),
  ])

/* until this one is in, the browser doesn't know the typeface exists */
export const fontStyles = () => Promise.all(links(false).map(settled))
