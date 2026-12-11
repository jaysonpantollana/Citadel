// Stress/health check for the Citadel dev server on http://localhost:3002/
// Usage: node scripts/stress-dev.mjs [all|health|concurrency|syntax|recovery|soak]
// Exits 1 if any selected phase FAILs. Recovery phase kills the Vite child
// process (pid from .logs/supervisor.pid) and asserts the supervisor revives it.
import { readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "http://localhost:3002";
const only = process.argv[2] ?? "all";
const run = (name) => only === "all" || only === name;
let failures = 0;

function report(phase, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"} ${phase} — ${detail}`);
  if (!ok) failures++;
}

async function timedFetch(url, timeoutMs = 15000) {
  const t0 = performance.now();
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  await res.arrayBuffer();
  return { status: res.status, ms: performance.now() - t0 };
}

function stats(samples) {
  const s = [...samples].sort((a, b) => a - b);
  const at = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { n: s.length, p50: at(0.5), p95: at(0.95), max: s[s.length - 1] };
}

async function wait200(deadlineMs) {
  const t0 = performance.now();
  while (performance.now() - t0 < deadlineMs) {
    try {
      const r = await timedFetch(`${BASE}/`, 2000);
      if (r.status === 200) return performance.now() - t0;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return -1;
}

async function readPidFile() {
  try {
    return JSON.parse(
      await readFile(path.join(root, ".logs", "supervisor.pid"), "utf8"),
    );
  } catch {
    return null;
  }
}

async function health() {
  const samples = [];
  for (let i = 0; i < 5; i++) {
    const r = await timedFetch(`${BASE}/`);
    if (r.status !== 200)
      return report("health", false, `GET / -> ${r.status}`);
    samples.push(r.ms);
  }
  const warm = stats(samples.slice(1));
  report(
    "health",
    warm.p95 < 1000,
    `warm GET / p50=${warm.p50.toFixed(0)}ms p95=${warm.p95.toFixed(0)}ms max=${warm.max.toFixed(0)}ms`,
  );
}

async function warmup() {
  // A browser load pays one-time transform/dep-optimization cost; do it
  // uncounted (twice: first hit cold, second absorbs optimizer crawl).
  for (let i = 0; i < 2; i++) {
    await timedFetch(`${BASE}/`).catch(() => {});
    await timedFetch(`${BASE}/src/main.tsx`).catch(() => {});
  }
}

async function concurrency() {
  await warmup();
  const jobs = [];
  for (let i = 0; i < 100; i++) jobs.push(timedFetch(`${BASE}/`));
  for (let i = 0; i < 50; i++) jobs.push(timedFetch(`${BASE}/src/main.tsx`));
  const t0 = performance.now();
  const results = await Promise.allSettled(jobs);
  const wall = performance.now() - t0;
  const bad = results.filter(
    (r) => r.status !== "fulfilled" || r.value.status !== 200,
  );
  const samples = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value.ms);
  const s = stats(samples);
  report(
    "concurrency",
    bad.length === 0 && s.p95 < 2000,
    `150 parallel requests, ${bad.length} bad, wall=${wall.toFixed(0)}ms p95=${s.p95.toFixed(0)}ms max=${s.max.toFixed(0)}ms`,
  );
}

async function syntax() {
  const probe = path.join(root, "src", "__stress_probe__.tsx");
  await writeFile(probe, "export const broken = ;\n");
  try {
    let probeStatus = "n/a";
    try {
      probeStatus = String(
        (await timedFetch(`${BASE}/src/__stress_probe__.tsx`)).status,
      );
    } catch {
      probeStatus = "error";
    }
    const r = await timedFetch(`${BASE}/`);
    report(
      "syntax",
      r.status === 200,
      `broken module -> ${probeStatus}, GET / still -> ${r.status}`,
    );
  } finally {
    await rm(probe, { force: true });
  }
}

async function recovery() {
  const info = await readPidFile();
  if (!info?.child)
    return report(
      "recovery",
      false,
      "no .logs/supervisor.pid with child pid — no supervisor guarding port 3002",
    );
  const oldChild = info.child;
  try {
    process.kill(oldChild, "SIGKILL");
  } catch (e) {
    return report(
      "recovery",
      false,
      `cannot kill child ${oldChild}: ${e.message}`,
    );
  }
  const downErr = await timedFetch(`${BASE}/`, 2000).then(
    () => "still-200",
    () => "down",
  );
  const recoveredMs = await wait200(25000);
  const after = await readPidFile();
  const newChild = after?.child;
  const ok = recoveredMs >= 0 && newChild && newChild !== oldChild;
  report(
    "recovery",
    ok,
    `killed vite pid=${oldChild} (immediately: ${downErr}), HTTP 200 again after ${recoveredMs}ms, new pid=${newChild ?? "?"}`,
  );
}

async function soak() {
  await warmup();
  const seconds = 20;
  const deadline = Date.now() + seconds * 1000;
  let ok = 0,
    bad = 0;
  const samples = [];
  async function worker() {
    while (Date.now() < deadline) {
      try {
        const r = await timedFetch(`${BASE}/`, 5000);
        if (r.status === 200) {
          ok++;
          samples.push(r.ms);
        } else bad++;
      } catch {
        bad++;
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  const s = stats(samples.length ? samples : [0]);
  report(
    "soak",
    bad === 0 && ok >= 100,
    `${seconds}s soak: ${ok} ok, ${bad} errors, p50=${s.p50.toFixed(0)}ms p95=${s.p95.toFixed(0)}ms`,
  );
}

if (run("health"))
  await health().catch((e) => report("health", false, e.message));
if (run("concurrency"))
  await concurrency().catch((e) => report("concurrency", false, e.message));
if (run("syntax"))
  await syntax().catch((e) => report("syntax", false, e.message));
if (run("recovery"))
  await recovery().catch((e) => report("recovery", false, e.message));
if (run("soak")) await soak().catch((e) => report("soak", false, e.message));

console.log(failures ? `\n${failures} phase(s) FAILED` : "\nALL PHASES PASSED");
process.exit(failures ? 1 : 0);
