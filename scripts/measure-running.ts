// Measures the app and its server while they run: times and memory. Used by measure.ts.
// Everything happens in a new folder under /tmp that stands in for the home folder, with 1,000 made-up threads, so
// your own threads, settings and running server aren't touched. Each value is the middle one of several, or
// the smallest and the largest where they differ much.
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";

const THREADS = 1000;
const STARTS = 7;
const middle = (all: number[]) => [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)]!;
const ends = (all: number[]): [number, number] => [Math.min(...all), Math.max(...all)];
const say = (what: string, all: number[]) => console.log(`${what}: ${middle(all).toFixed(3)} (${Math.min(...all).toFixed(3)} to ${Math.max(...all).toFixed(3)}, ${all.length} times)`);
const until = async (what: string, seconds: number, done: () => boolean) => {
  for (const from = Date.now(); !done(); await Bun.sleep(50)) if (Date.now() - from > seconds * 1000) throw new Error(`Waited ${seconds} s for this: ${what}`);
};

// What Activity Monitor calls "Memory", in bytes.
async function memory(pid: number) {
  const text = await Bun.$`footprint -f bytes ${pid}`.text();
  const bytes = /Footprint: (\d+) B/.exec(text)?.[1];
  if (!bytes) throw new Error(`footprint said: ${text}`);
  return Number(bytes);
}

/** One line of JSON for each message, over the server's socket or through its `connect`. */
class Client {
  #rest = "";
  #next = 1;
  #waiting = new Map<number, { yes: (x: any) => void; no: (e: Error) => void }>();
  events: any[] = [];
  constructor(readonly write: (line: string) => void, readonly close: () => void) {}
  take(text: string) {
    const lines = (this.#rest + text).split("\n");
    this.#rest = lines.pop()!;
    for (const line of lines) {
      const m = JSON.parse(line);
      const asked = this.#waiting.get(m.id);
      if (!asked) { if (m.params) this.events.push(m.params.event); continue; }
      this.#waiting.delete(m.id);
      if (m.error) asked.no(new Error(m.error.message));
      else asked.yes(typeof m.result === "object" ? Object.values(m.result)[0] : m.result);
    }
  }
  ask(method: string, params: object = {}) {
    const id = this.#next++;
    return new Promise<any>((yes, no) => {
      this.#waiting.set(id, { yes, no });
      this.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }
  hello() { return this.ask("hello", { version: 5, client: "measure" }); }
}

const WORDS = "the a server window thread reply model file change test line error build folder token request machine answer list open close read write first last small large fast slow new old why how when which reads keeps sends waits returns fails works needs without after before again every only".split(" ");

/** Words that are the same in each run, but others in each thread. */
function talker(seed: number) {
  const word = () => WORDS[(seed = (seed * 1103515245 + 12345) % 2147483648) % WORDS.length | 0]!;
  return (bytes: number) => { let s = ""; while (s.length < bytes) s += `${word()} `; return s.trim(); };
}

function madeUpThread(n: number, account: string) {
  const id = (kind: string, k = 0) => `${kind}${(n * 100 + k).toString(16).padStart(24, "0")}`;
  const talk = talker(n + 1);
  const at = Date.now() - n * 3_600_000;
  const messages = Array.from({ length: 20 }, (_, k) => ({
    id: id("m", k), role: k % 2 ? "Assistant" : "User", status: "Complete", finish: k % 2 ? "Complete" : null, created_at: at,
    parts: [{ body: { Text: { text: talk(k % 2 ? 4000 : 400) } }, extra: null }], account_id: k % 2 ? account : "", model: k % 2 ? "words" : "",
  }));
  return { id: id("t"), json: JSON.stringify({ version: 2, id: id("t"), title: talk(24), account_id: account, model: "words", messages, created_at: at, updated_at: at }) };
}

export interface Running { startMs: number; startRunningMs: number; serverMs: number; listMs: number; searchMs: number; bridgeMs: number; restBytes: number; repliesBytes: number; appBytes: [number, number]; textMB: number; replies: number }

export async function measureRunning(app: string, picture?: string): Promise<Running> {
  const programs = realpathSync(join(app, "Contents/MacOS"));
  const serverProgram = join(programs, "bloodyharness-server");
  const home = mkdtempSync("/tmp/bhm-"); // Short, because the path of a socket may not be long.
  const base = join(home, ".bloodyharness");
  const env = { HOME: home, PATH: "/usr/bin:/bin:/usr/sbin:/sbin", USER: process.env.USER ?? "", LANG: "en_US.UTF-8" };
  const threads = join(base, "data/threads");
  const socket = join(base, "run/server.sock");

  const dial = () => new Promise<Client>((yes, no) => {
    const s = connect(socket);
    s.setEncoding("utf8").setNoDelay(true);
    const c = new Client((line) => void s.write(line), () => void s.destroy());
    s.on("data", (text) => c.take(String(text))).on("error", no).on("connect", () => yes(c));
  });
  const reach = async () => {
    for (const from = performance.now(); ; ) {
      try { return await dial(); } catch (e) { if (performance.now() - from > 10_000) throw e; }
      await new Promise((r) => setImmediate(r));
    }
  };
  const serve = () => Bun.spawn([serverProgram, "serve"], { env, cwd: home, stdio: ["ignore", "ignore", "ignore"] });
  const shutdown = async () => {
    const c = await dial().catch(() => null);
    if (!c) return;
    await c.ask("server.shutdown", { when: "Now" }).catch(() => {});
    c.close();
    await until("the server ends", 10, () => !Bun.spawnSync(["lsof", "-t", join(base, "server.lock")]).stdout.length);
  };

  // A stand-in for a provider, so that replies need no key and no internet.
  const provider = Bun.serve({
    port: 0, hostname: "127.0.0.1",
    fetch(request) {
      if (!request.url.endsWith("/chat/completions")) return Response.json({ object: "list", data: [{ id: "words", object: "model" }] });
      const talk = talker(7);
      const chunk = (delta: object, finish: string | null = null) => `data: ${JSON.stringify({ id: "c", object: "chat.completion.chunk", model: "words", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
      const body = Array.from({ length: 200 }, () => chunk({ content: `${talk(20)} ` })).join("");
      return new Response(`${body}${chunk({}, "stop")}data: [DONE]\n\n`, { headers: { "Content-Type": "text/event-stream" } });
    },
  });

  try {
    console.log(`Making ${THREADS} threads in ${home}`);
    let server = serve();
    let c = await reach();
    await c.hello();
    const { account } = await c.ask("account.save", { account: { label: "Stand-in", api: "Custom", base_url: `http://127.0.0.1:${provider.port}/v1`, chat_api: "ChatCompletions", sign_in: "None", custom_models: ["words"] } });
    const accountId: string = account.account.id;
    c.close();
    await shutdown();
    await server.exited;
    mkdirSync(threads, { recursive: true });
    let bytes = 0;
    for (let n = 0; n < THREADS; n++) {
      const t = madeUpThread(n, accountId);
      bytes += t.json.length;
      writeFileSync(join(threads, `${t.id}.json`), t.json, { mode: 0o600 });
    }
    // The first start reads them all and writes its list and copies. Afterwards everything is as on any other day.
    server = serve();
    c = await reach();
    await c.hello();
    await c.ask("thread.list");
    await until("a copy of each thread", 180, () => readdirSync(threads).filter((f) => /^t.*\.bak$/.test(f)).length >= THREADS);
    c.close();
    await shutdown();
    await server.exited;

    const serverMs: number[] = [];
    for (let i = 0; i < STARTS + 1; i++) {
      const from = performance.now();
      server = serve();
      c = await reach();
      await c.hello();
      const { threads: listed, reading } = await c.ask("thread.list");
      const took = performance.now() - from;
      if (listed.length !== THREADS || reading) throw new Error(`The server listed ${listed.length} threads, and reading is ${reading}`);
      // macOS looks at a program when it first starts, so that start doesn't count.
      if (i > 0) serverMs.push(took);
      if (i < STARTS) { c.close(); await shutdown(); await server.exited; }
    }
    say("Server, from start to its list of threads, ms", serverMs);
    await Bun.sleep(5000);
    const restBytes = await memory(server.pid);
    say("Memory of the server at rest, bytes", [restBytes]);

    const time = async (times: number, what: () => Promise<unknown>) => {
      const all: number[] = [];
      for (let i = 0; i < times; i++) { const from = performance.now(); await what(); all.push(performance.now() - from); }
      return all;
    };
    const listMs = await time(50, () => c.ask("thread.list"));
    say("List of threads from a running server, ms", listMs);

    // A word that is in no thread, so that all of every thread has to be read.
    const searchMs = await time(STARTS, async () => {
      for (let from: string | null = ""; from !== null; ) {
        const found: any = await c.ask("search", { text: "zebrafish", project_id: null, archived: false, from });
        if (found.threads.length || found.unread) throw new Error("The search found what isn't there, or couldn't read a thread");
        from = found.next ?? null;
      }
    });
    // The first takes up to three times as long, or not, as macOS happens to have the files in memory.
    say("First search of all threads, ms", searchMs.splice(0, 1));
    say("Search of all threads again, ms", searchMs);

    // The same small question, straight to the socket and through the bridge, in turns.
    const child = Bun.spawn([serverProgram, "connect"], { env, cwd: home, stdin: "pipe", stdout: "pipe", stderr: "ignore" });
    const bridge = new Client((line) => { child.stdin.write(line); child.stdin.flush(); }, () => child.kill());
    void (async () => { const d = new TextDecoder(); for await (const part of child.stdout) bridge.take(d.decode(part, { stream: true })); })();
    await bridge.hello();
    const straight: number[] = [], bridged: number[] = [];
    for (let round = 0; round < 20; round++) {
      straight.push(...(await time(200, () => c.ask("server.status"))));
      bridged.push(...(await time(200, () => bridge.ask("server.status"))));
    }
    bridge.close();
    say("Question and answer over the socket, ms", straight);
    say("Question and answer through the bridge, ms", bridged);

    const replies = 100;
    for (let i = 0; i < replies; i++) {
      const { thread } = await c.ask("thread.create", { account_id: accountId, model: "words", project_id: null });
      c.events = [];
      await c.ask("thread.send", { thread_id: thread.id, text: "Go on" });
      await until("a reply", 20, () => c.events.some((e) => e.ReplyFinished));
      const { thread: after } = await c.ask("thread.open", { thread_id: thread.id });
      if (after.messages.at(-1).status !== "Complete") throw new Error(`A reply failed: ${JSON.stringify(after.messages.at(-1).error)}`);
      await c.ask("thread.delete", { thread_id: thread.id });
    }
    await Bun.sleep(5000);
    const repliesBytes = await memory(server.pid);
    say(`Memory of the server after ${replies} replies, bytes`, [repliesBytes]);
    c.close();
    await shutdown();

    const watcher = join(home, "measure-window");
    await Bun.$`swiftc -O ${join(import.meta.dir, "measure-window.swift")} -o ${watcher}`.quiet();
    const appBytes: number[] = [];
    const open = async (withServer: boolean, shot: string[] = []) => {
      if (!withServer) await shutdown();
      const w = Bun.spawn([watcher, join(programs, "bloodyharness"), ...shot], { env, cwd: home, stdin: "pipe", stdout: "pipe", stderr: "inherit" });
      const { value } = await w.stdout.getReader().read();
      if (!value) throw new Error("The window couldn't be measured");
      const seen = JSON.parse(new TextDecoder().decode(value)) as { pid: number; window: number; full: number };
      await Bun.sleep(500);
      appBytes.push(await memory(seen.pid));
      w.stdin.end();
      await w.exited;
      return seen.full;
    };
    await open(false, picture ? [picture] : []); // Doesn't count, as above.
    appBytes.length = 0;
    const cold: number[] = [], warm: number[] = [];
    for (let i = 0; i < STARTS; i++) { cold.push(await open(false)); warm.push(await open(true)); }
    say("Window with its list of threads, no server running, ms", cold);
    say("Window with its list of threads, server running, ms", warm);
    say("Memory of the app with its window open, bytes", appBytes);

    return {
      startMs: middle(cold), startRunningMs: middle(warm), serverMs: middle(serverMs), listMs: middle(listMs), searchMs: middle(searchMs),
      bridgeMs: middle(bridged) - middle(straight), restBytes, repliesBytes, appBytes: ends(appBytes), textMB: bytes / 1e6, replies,
    };
  } finally {
    await shutdown();
    void provider.stop(true);
    rmSync(home, { recursive: true, force: true });
  }
}

if (import.meta.main) console.log(await measureRunning(process.argv[2]!, process.argv[3]));
