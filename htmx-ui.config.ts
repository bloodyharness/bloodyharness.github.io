// htmx-ui-engine config. Every option is optional; see
// https://github.com/susonwaiba/htmx-ui/tree/main/packages/engine
import { defineConfig } from "htmx-ui-engine";
import agents from "./scripts/agents";

export default defineConfig({
  // The address the site is published at. The sitemap, the canonical link and the
  // picture for shared links need it. $SITE_URL overrides it.
  url: "https://bloodyharness.github.io",
  // Google Tag Manager's container. Only the workflow that publishes the site sets it, so that
  // the dev server and builds on your own computer don't count as visits.
  globals: { gtm: process.env.GTM_ID },
  plugins: [agents()],
});
