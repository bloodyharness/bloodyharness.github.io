# bloodyharness-website

The homepage of [BloodyHarness](https://github.com/bloodyharness/bloodyharness), at https://bloodyharness.github.io. An [htmx-ui](https://github.com/susonwaiba/htmx-ui) site.

Every push to `main` is built and published by [a workflow](.github/workflows/deploy.yml).

```sh
bun install
bun run dev       # dev server with HMR at http://localhost:3000
bun run build     # static build in dist/
bun run preview   # serve dist/
```

- `pages/**/*.html`: routes (`pages/index.html` -> `/`), Nunjucks templates
- `layouts/`, `partials/`: shared markup; `data/*.json`: read with `json()`
- `app.ts`, `styles.css`: client entry and Tailwind + htmx-ui styles
- `public/`: served and copied as-is
- `htmx-ui.config.ts`: engine options and the site's address
- `AGENTS.md`: guidance for AI coding agents working on the site
