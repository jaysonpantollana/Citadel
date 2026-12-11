// Detached Vite supervisor for Citadel (port 3002).
// Spawns Vite directly with node (no npm/cmd chain), restarts it on any exit
// with capped backoff, and logs to .logs/dev.log. Singleton via
// .logs/supervisor.pid; refuses to fight an existing server on 3002.
// Stop gracefully: create .logs/dev.stop (scripts/dev.ps1 -Action Stop does).
// ponytail: log rotation is one rename at >5MB on startup, no rolling window —
// add real rotation only if .logs/dev.log.old churn ever matters.
import { spawn } from "node:child_process";
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const logsDir = path.join(root, ".logs");
const logPath = path.join(logsDir, "dev.log");
const pidPath = path.join(logsDir, "supervisor.pid");
const stopPath = path.join(logsDir, "dev.stop");
const viteBin = path.join(root, "node_modules", "vite", "bin", "vite.js");

mkdirSync(logsDir, { recursive: true });
try {
  if (statSync(logPath).size > 5 * 1024 * 1024)
    renameSync(logPath, `${logPath}.old`);
} catch {
  /* no log yet */
}
const logStream = createWriteStream(logPath, { flags: "a" });
const log = (msg) =>
  logStream.write(
    `[${new Date().toISOString()}] [supervisor ${process.pid}] ${msg}\n`,
  );

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
try {
  const prev = JSON.parse(readFileSync(pidPath, "utf8"));
  if (
    prev.supervisor &&
    prev.supervisor !== process.pid &&
    alive(prev.supervisor)
  ) {
    log(`another supervisor already running (pid ${prev.supervisor}); exiting`);
    process.exit(0);
  }
} catch {
  /* no/!stale pidfile */
}

if (!existsSync(viteBin)) {
  log(`vite not found at ${viteBin} — run npm install first; exiting`);
  process.exit(1);
}

const portBusy = () =>
  new Promise((resolve) => {
    const sock = net.createConnection({ host: "127.0.0.1", port: 3002 });
    const done = (v) => {
      sock.destroy();
      resolve(v);
    };
    sock.once("connect", () => done(true));
    sock.once("error", () => done(false));
    sock.setTimeout(400, () => done(false));
  });

const sleepUnlessStopped = (ms) =>
  new Promise((resolve) => {
    const t0 = Date.now();
    const tick = () => {
      if (existsSync(stopPath) || Date.now() - t0 >= ms) resolve();
      else setTimeout(tick, 200);
    };
    tick();
  });

let stopping = false;
let child = null;
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    stopping = true;
    try {
      child?.kill();
    } catch {
      /* already gone */
    }
  });
}

log("supervisor starting");
let attempts = 0;
while (!stopping && !existsSync(stopPath)) {
  if (await portBusy()) {
    log("port 3002 already serving (unmanaged instance); supervisor exiting");
    break;
  }
  const startedAt = Date.now();
  child = spawn(
    process.execPath,
    [viteBin, "--port=3002", "--host=0.0.0.0", "--strictPort"],
    {
      cwd: root,
      stdio: ["ignore", logStream, logStream],
      windowsHide: true,
    },
  );
  writeFileSync(
    pidPath,
    JSON.stringify({
      supervisor: process.pid,
      child: child.pid,
      startedAt: new Date(startedAt).toISOString(),
    }),
  );
  log(`vite spawned pid=${child.pid}`);

  const stopWatcher = setInterval(() => {
    if (existsSync(stopPath)) {
      stopping = true;
      try {
        child?.kill();
      } catch {
        /* gone */
      }
    }
  }, 500);
  const exitInfo = await new Promise((resolve) => {
    child.once("error", (err) => resolve({ code: -1, signal: err.message }));
    child.once("exit", (code, signal) => resolve({ code, signal }));
  });
  clearInterval(stopWatcher);
  const livedMs = Date.now() - startedAt;
  log(
    `vite pid=${child.pid} exited code=${exitInfo.code} signal=${exitInfo.signal ?? "-"} after ${(livedMs / 1000).toFixed(1)}s`,
  );
  child = null;
  if (stopping || existsSync(stopPath)) break;

  if (livedMs > 30000) attempts = 0;
  const delay = Math.min(1000 * 2 ** attempts, 5000);
  attempts++;
  log(`restarting vite in ${delay}ms`);
  await sleepUnlessStopped(delay);
}

try {
  const cur = JSON.parse(readFileSync(pidPath, "utf8"));
  if (cur.supervisor === process.pid) unlinkSync(pidPath);
} catch {
  /* already gone */
}
log("supervisor stopped");
logStream.end();
process.exit(0);
