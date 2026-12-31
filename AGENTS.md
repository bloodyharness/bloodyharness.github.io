# AGENTS.md

Guidance for AI coding agents (and people) working on bloodyharness-website.

<!-- htmx-ui:start v0.3.1: written by create-htmx-ui and refreshed on upgrade. Put your own notes after the end marker. -->
## Stack

- [htmx-ui](https://susonwaiba.github.io/htmx-ui/docs) 0.3.1: Tailwind CSS v4 components, plain HTML classes and `data-*` behaviours.
- [htmx](https://htmx.org) 4 for server round trips (`hx-get`, `hx-post`, `hx-target`, `hx-swap`).
- Pages are [Nunjucks](https://mozilla.github.io/nunjucks/) templates built by htmx-ui-engine.
- No React, JSX, Vue or Svelte. No CSS framework other than Tailwind.

## Layout

| Path | What |
| :--- | :--- |
| `pages/**/*.html` | Routes: `pages/index.html` is `/`, `pages/blog/post.html` is `/blog/post` |
| `layouts/` | Page shells; pages `{% extends "layouts/base.html" %}` and fill `{% block content %}` |
| `partials/` | Shared markup: `{% include "partials/header.html" %}` |
| `data/*.json` | Content, read in templates with `json("data/site.json")` |
| `public/` | Served and copied as-is (`public/logo.svg` is `/logo.svg`) |
| `app.ts` | Client entry: htmx, styles, `initComponents()` |
| `styles.css` | Tailwind + htmx-ui styles, and theme token overrides only |
| `htmx-ui.config.ts` | Engine options, the site's address, and plugins |
| `agents/` | Templates of `llms.txt` and `index.md`, for agents |

## Conventions

- Use htmx-ui component classes (`btn btn-primary`, `card`, `badge`, `alert`, `input`…) and Tailwind utilities. Don't write custom CSS when a component or utility does it.
- Colours come from tokens (`bg-background`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`…), so light and dark mode both work. Don't hard-code colours.
- Interactive components are `data-*` attributes (`data-dialog`, `data-dropdown`, `data-tabs`…). `initComponents()` wires them, including in content htmx swaps in.
- Macros: `{% from "components/icon/icon.html" import icon %}` then `{{ icon("arrow-right") }}`. Icon names are the files in `node_modules/htmx-ui/src/icons/`.
- Template helpers: `json()`, `svg()`, `glob()`, `asset()`, `url()`. Long text goes in `.prose`; components inside it take `not-prose`.
- Look a component up before using it. Copy the markup from its docs page instead of guessing class names.

## Docs (htmx-ui 0.3)

- Index of every page: https://susonwaiba.github.io/htmx-ui/llms.txt (add `.md` to any docs URL for Markdown, e.g. https://susonwaiba.github.io/htmx-ui/docs/components/button.md).
- Older versions: https://susonwaiba.github.io/htmx-ui/docs/versions.json. This project is on 0.3.

## Commands

```sh
bun run dev       # dev server with hot reload
bun run build     # static build in dist/
bun run preview   # serve dist/
```

Upgrade htmx-ui with `bunx htmx-ui-upgrade@latest`. It rewrites the code and `package.json` together. Don't change the htmx-ui versions in `package.json` by hand.
<!-- htmx-ui:end -->

## This project

The homepage of BloodyHarness, a native app for AI models and coding agents. The app's repo is `../bloodyharness`; its `README.md` and `docs/` are the source for every claim and for the wording here.

- **Pages:** `/`, and `pages/404.html`.
- **Order:** hero, one large picture, a red band with four numbers, then a section for each group of features (models, projects, agents, persistent agents, machines, tools and looks, reports), speed and size, install, early release.
- **Look:** after blood-lang.org and bloodrain.dev: near black, blood red, bone, JetBrains Mono, Anton for the name, headings and big numbers, a narrow column that says it beside a wide one that shows it. Dark only, on purpose: `class="dark"` is fixed, and the tokens in `styles.css` are set for it.
- **Icon:** `public/favicon.svg`: a drop held by four straps and a ring. The app's own, with macOS's margin, is in its repo. The hero, `scripts/drop.ts`, draws the same thing in dithered pixels.
- **Motion:** quiet, and only while it is on screen. `scripts/pixels.ts` has the colours, the dithering and the clock for all pixel pictures; `scripts/scenes.ts` draws one beside each group of features and the drips under the band; `scripts/motion.ts` lets pictures rise, bars grow and numbers count. With reduced motion, or without scripts, everything stands there finished. A new section gets its scene through `intro(title, scene)`.
- **Search and sharing:** `title` and `description` in `data/site.json` are for search results and shared links; keep them under some 60 and 160 characters. The tags are in `layouts/base.html`, the structured data in `pages/index.html`: only what the page itself says. `public/card.png` is made with `scripts/card.js`.
- **For agents:** `scripts/agents.ts` writes `robots.txt`, `sitemap.xml`, `llms.txt` and `index.md` in dev and in the build. The last two are templates in `agents/`, filled from `data/`. Text that stands in `pages/index.html` itself is repeated in `agents/index.md`, so change both.
- **Address:** https://bloodyharness.github.io, set as `url` in `htmx-ui.config.ts`. The sitemap, the canonical link and the picture for shared links come from it.
- **Publishing:** every push to `main` goes live, through `.github/workflows/deploy.yml` and GitHub Pages. Pull requests are only built.
- **Analytics:** Google Tag Manager, on the published site only: `deploy.yml` sets `GTM_ID`, `htmx-ui.config.ts` hands it to `layouts/base.html`. Without it, in dev and in local builds, there is no tag. "No telemetry" on the page is about the app.
- **Voice:** plain and short. No version of Blood, and no "coming soon": the page is written for release day.
- **Links:** `github` in `data/site.json` is the organization, `repo` the app. Every link to another site opens in a new tab, with `target="_blank" rel="noopener"`.
- **Pictures:** `shots` in `data/home.json`, shown with the `shot("id")` macro, which also puts them in the lightbox (`scripts/lightbox.ts`). They are real renders of the app's `--demo` data at twice the size, 1280×800 (`wide`) or 800×640 (`larger` is 1000×800, which the two columns of `shortcuts` need), as AVIF (`sips -s format avif`). They are dark, except for `chat-light`: one light picture is enough to say that there is a light theme.
- **New pictures:** `scripts/screens.patch` turns a *copy* of the app, never the app itself, into a program that renders them: `git apply`, `blood build packages/desktop -o shoot`, then `./shoot thread dark 1280 800` writes `/tmp/bhshots/out/thread.png`. The patch is for v0.2.0. The scenes are in `steps` of `desktop.blood`, their made-up world is in `stage.blood`.
- **Fonts** are in `public/fonts/`, without a CDN.
- **Numbers of our app:** sizes, times and memory are all measured by us, with `bun scripts/measure.ts APP ZIP`, which writes them into `data/home.json`. Don't write them anywhere else, and don't take any from the app's docs. It runs the app and its server in a folder of its own under `/tmp` with 1,000 made-up threads (`scripts/measure-running.ts`), and times the window by its pictures (`scripts/measure-window.swift`), so the terminal needs the permission to record the screen. Nothing else should be busy meanwhile.
- **What to measure:** what `scripts/build-servers.sh` and then `scripts/release.sh macos` of the app make from a commit, in a copy of it. A release has only a list of servers for other machines and downloads the one that is needed; a build of `scripts/build-app.sh` alone may have four of them inside, which isn't what people get.
- **Sizes of the other tools** (`sizes` in `data/home.json`) were measured by hand on 2026-12-28 on an M1 with 8 GB: apps as the sum of their files in bytes (1 MB is 1,000,000), unpacked from the official downloads and never started; command lines as the unpacked size of the npm package for Apple silicon (Claude Code, Codex) or of the zip on GitHub (OpenCode). Codex desktop was merged into the ChatGPT app in July 2026, so its official download is that app. Measure the sizes again together, with versions and date.
