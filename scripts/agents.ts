// What search engines and agents read: robots.txt, sitemap.xml, llms.txt and the page as Markdown. The texts are
// templates in agents/, filled from data/ like the page, so that both always say the same.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { definePlugin, render, type ResolvedConfig } from "htmx-ui-engine";

const TYPES = { "/robots.txt": "text/plain", "/sitemap.xml": "application/xml", "/llms.txt": "text/plain", "/index.md": "text/markdown" };
type Path = keyof typeof TYPES;

export default function agents() {
  let config: ResolvedConfig;

  const text = (path: Path): string | null => {
    const { origin } = config;
    if (path === "/robots.txt") return `User-agent: *\nAllow: /\n${origin && `\nSitemap: ${origin}/sitemap.xml\n`}`;
    if (path === "/sitemap.xml")
      return origin && `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n</urlset>\n`;
    // Templates escape for HTML, which these aren't.
    return render(resolve(config.root, `agents${path}`), { roots: config.roots, origin })
      .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  };
  const answer = (path: Path) => () => {
    const body = text(path);
    return body ? new Response(body, { headers: { "Content-Type": `${TYPES[path]}; charset=utf-8` } }) : new Response("Not found", { status: 404 });
  };
  const paths = Object.keys(TYPES) as Path[];

  return definePlugin({
    name: "agents",
    configResolved: (c) => void (config = c),
    routes: Object.fromEntries(paths.map((path) => [path, answer(path)])),
    build: {
      done: ({ outDir }) => {
        for (const path of paths) {
          const body = text(path);
          if (body) writeFileSync(resolve(outDir, path.slice(1)), body);
        }
        if (!config.origin) console.warn("No site address: set `url` in htmx-ui.config.ts, or $SITE_URL. Without it there is no sitemap, no canonical link and no picture for shared links.");
      },
    },
  });
}
