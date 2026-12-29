// Measures a Mac release and puts every number about it into data/home.json, where the page and the texts for agents
// take them from: its sizes here, times and memory with measure-running.ts.
//   bun scripts/measure.ts BloodyHarness.app BloodyHarness-macos-arm64.zip
// Takes about a minute. Leave the computer alone meanwhile: windows of the app open and close by themselves.
// Both are what `scripts/release.sh macos` of the app makes, in build/ and build/release/. Files are added up in
// bytes, and 1 MB is 1,000,000.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { measureRunning } from "./measure-running";

const [app, zip] = process.argv.slice(2);
if (!app || !zip) throw new Error("Which app, and which zip? See the top of this file");

const file = new URL("../data/home.json", import.meta.url).pathname;
const home = JSON.parse(readFileSync(file, "utf8"));
const size = (path: string) => statSync(path).size;
const mb = (bytes: number) => (bytes / 1e6).toFixed(1);

// A release has only the list of servers for other machines. With the programs beside it, it isn't what people get.
const list = join(app, "Contents/Resources/servers");
if (!existsSync(join(list, "programs.json")) || readdirSync(list).length > 1) throw new Error("This isn't the app of a release: its servers/ should have programs.json and nothing else");
const servers = JSON.parse(readFileSync(join(list, "programs.json"), "utf8")).programs.map((p: { bytes: number }) => p.bytes);

const total = readdirSync(app, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile()).reduce((sum, f) => sum + size(join(f.parentPath, f.name)), 0);
const ui = size(join(app, "Contents/MacOS/bloodyharness"));
const server = size(join(app, "Contents/MacOS/bloodyharness-server"));

const run = await measureRunning(app);
const time = (ms: number) => (ms >= 100 ? `${(ms / 1000).toFixed(2)} s` : ms >= 1 ? `${Math.round(ms)} ms` : ms >= 0.01 ? `${ms.toFixed(2)} ms` : "under 0.01 ms");
const whole = (bytes: number) => `${Math.round(bytes / 1e6)} MB`;

home.app = {
  total: mb(total), download: mb(size(zip)), server: { from: mb(Math.min(...servers)), to: mb(Math.max(...servers)) },
  startMs: Math.round(run.startMs / 10) * 10, start: time(run.startMs),
  measured: { on: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), mac: cpus()[0]!.model },
};
home.numbers = [
  { value: time(run.startMs), label: "from start to an open window with 1,000 threads in its list, server included" },
  { value: time(run.serverMs), label: "for the server to start and answer, with 1,000 threads saved" },
  { value: `${home.app.total} MB`, label: "for the whole Mac app, its server included" },
  { value: whole(run.restBytes), label: "of memory for the server at rest, with 1,000 threads" },
];
home.measured = [
  { what: "Open the window when the server is running already", value: time(run.startRunningMs) },
  { what: "List 1,000 threads", value: time(run.listMs) },
  { what: `Search all ${Math.round(run.textMB)} MB of 1,000 threads again, without an index`, value: time(run.searchMs) },
  { what: "What the bridge to another machine adds to a question and its answer, without the network", value: time(run.bridgeMs) },
  { what: `Memory of the server after ${run.replies} replies`, value: whole(run.repliesBytes) },
  { what: "Memory of the app with its window open", value: `${Math.round(run.appBytes[0] / 1e6)} to ${whole(run.appBytes[1])}` },
];
home.bundle = [
  { name: "The app", bytes: ui, note: "Everything you see.", tone: "bg-primary" },
  { name: "Its server", bytes: server, note: "Threads, models, tools and files.", tone: "bg-primary/60" },
  { name: "Icon, licences and the like", bytes: total - ui - server, note: "", tone: "bg-foreground" },
].map(({ bytes, ...b }) => ({ ...b, mb: `${mb(bytes)} MB`, width: +((bytes / total) * 100).toFixed(2) }));

const apps = home.sizes.flatMap((g: { apps: object[] }) => g.apps);
Object.assign(apps.find((a: { ours: boolean }) => a.ours), { bytes: total, mb: `${Math.round(total / 1e6)} MB`, built: "app and server" });
const largest = Math.max(...apps.map((a: { bytes: number }) => a.bytes));
for (const a of apps) a.width = +((a.bytes / largest) * 100).toFixed(2);

writeFileSync(file, JSON.stringify(home, null, 2) + "\n");
console.log(home.app, home.numbers, home.measured, home.bundle.map((b: { name: string; mb: string }) => `${b.name}: ${b.mb}`));
