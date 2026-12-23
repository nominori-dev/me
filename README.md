# Portfolio

My personal site: [me-snowy-zeta-34.vercel.app](https://me-snowy-zeta-34.vercel.app)

Built with Next.js, TypeScript, Tailwind CSS, MDX and Three.js. Project pages are MDX files in `content/projects/`,
and their frontmatter is validated with Zod at build time.

Each case has its own demo and card in `src/app/(home)/projects/cases/`. Case pages also show the project's README and any
Markdown files listed under `docs`, read from GitHub and refreshed hourly. Use `path` for a file in the repository and
`url` for an external page.

```bash
npm ci
npm run dev     # local development server
npm run lint
npm run build
```
