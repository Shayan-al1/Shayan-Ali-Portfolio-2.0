export const mail = 'shayan.dota88@gmail.com'

export const intro =
  'Frontend developer in Karachi. I build Shopify stores, React apps and websites that move.'

/*
  Each project needs public/media/<id>.mp4 and a cover, public/media/<id>.<cover>.
  A project with an `old` version shows the new one first.
*/
export const projects = [
  {
    id: 'laiba',
    name: 'Laiba Raza',
    cover: 'webp',
    text: 'A fashion designer’s portfolio, where moths and dresses form from thousands of tiny scales.',
    role: 'Three.js, scroll motion',
    links: [['Visit the site', 'https://syeda-laiba-portfolio.vercel.app']],
  },
  {
    id: 'moorabbin',
    name: 'Moorabbin Tyres',
    cover: 'jpg',
    text: 'A redesign concept for a tyre and wheel workshop. One 3D tyre rolls through the whole site.',
    role: 'Version 2.0. React, Three.js, GSAP',
    links: [['Code', 'https://github.com/Shayan-al1/Moorabbin-Tyres-2.0']],
    old: {
      id: 'moorabbin-old',
      cover: 'webp',
      text: 'The first version: a simple site with online booking, which I built as freelance work.',
      role: 'Version 1.0. React',
      links: [['Visit the site', 'https://www.moorabbintyres.com']],
    },
  },
  {
    id: 'presia',
    name: 'Shopify apps',
    cover: 'jpg',
    text: 'The admin screens merchants use to set up three Shopify apps.',
    role: 'At Glacier Agency, React and Tailwind',
    links: [
      ['Presia', 'https://apps.shopify.com/presia'],
      ['Alira', 'https://apps.shopify.com/alira'],
      ['Varia', 'https://apps.shopify.com/varia'],
    ],
  },
  {
    id: 'pehar',
    name: 'Pehar watches',
    cover: 'jpg',
    text: 'A concept brand with eight watches, one for each part of the day. You can build your own in 3D.',
    role: 'Brand, design and build. Three.js, GSAP',
    links: [],
  },
  {
    id: 'kaven',
    name: 'Kaven Homes',
    cover: 'webp',
    text: 'Custom slide-in navigation for a home builder’s site, on desktop and mobile.',
    role: 'Squarespace with custom code',
    links: [['Visit the site', 'https://kaven.ca']],
  },
  {
    id: 'connectstud',
    name: 'ConnectStud',
    cover: 'jpg',
    text: 'A social network for university students, where everyone has an ID card on a lanyard.',
    role: 'Final year project, version 2.0. Design and frontend, React',
    links: [['Code', 'https://github.com/Shayan-al1/ConnectStud-2.0']],
    old: {
      id: 'connectstud-old',
      cover: 'jpg',
      text: 'The original final year project, before the redesign. Students could join communities, post and chat.',
      role: 'Version 1.0. I built the frontend in React',
      links: [['Code', 'https://github.com/Shayan-al1/ConnectStud-MERN-STACK']],
    },
  },
]

/* listed on the page, and printed on the sheet */
export const jobs = [
  {
    company: 'Glacier Agency',
    note: ', remote',
    dates: 'Jan 2025 to Jun 2026',
    text: 'Shopify storefronts, app interfaces, Squarespace builds and cloud deploys.',
  },
  {
    company: 'Source Tech Solutions',
    note: '',
    dates: 'May to Sep 2024',
    text: 'Responsive components for client sites.',
  },
  {
    company: 'TAPMAD',
    note: ', internship',
    dates: 'Oct to Dec 2023',
    text: 'React features and interface fixes.',
  },
]

export const facts = [
  [
    'What I work with',
    'React, Shopify Liquid, JavaScript, Tailwind, GSAP, Three.js, Squarespace, Google Cloud, Cloudflare.',
  ],
  ['Iqra University', 'BS Software Engineering, 2020 to 2025.'],
]

/* everything in the list, in order */
export const pages = [
  ...projects,
  { id: 'cv', name: 'Experience', gap: true },
  { id: 'hello', name: 'Contact' },
]

export const coverUrl = (print) => `/media/${print.id}.${print.cover}`
export const clipUrl = (print) => `/media/${print.id}.mp4`
