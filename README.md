# Shayan Ali, portfolio

A portfolio on one sheet of paper. It flies in as a paper plane and unfolds. Choosing a project crumples the sheet, then opens it with that work playing on it.

Built with React, Vite, Tailwind CSS and Three.js.

## Files

- `src/data/pages.js`: the projects, jobs and contact email. Edit this to change the content.
- `src/App.jsx`: which page is open, the full-size view and the keyboard controls
- `src/components/`: the parts of the page
- `src/paper/`: the sheet of paper, drawn with Three.js
- `src/index.css`: Tailwind, with the colours, typeface and breakpoints
- `public/media/`: a recording and a cover image for each project, old version and app
- `public/Shayan_Ali_CV.pdf`: the CV behind the Download CV link. Replace it with a file of the same name to update it.

## Run it locally

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist/`, and `npm run preview` serves it.

## Deploy

Import the repository on Vercel, or run `npx vercel --prod` in this folder. `vercel.json` has the settings.
