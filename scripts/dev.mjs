// Cross-platform dev-server lifecycle: start / stop / status.
// Replaces the PowerShell-only scripts/dev.ps1 wrapper (same semantics):
// Start spawns scripts/dev-supervisor.mjs detached (it auto-restarts Vite on
// port 3002 and logs to .logs/dev.log). Stop creates .logs/dev.stop so the
// supervisor shuts Vite down gracefully, then force-kills if needed.
// Status reports supervisor/vite pids from .logs/supervisor.pid + HTTP health.
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const logsDir = path.join(root, ".logs");
const pidPath = path.join(logsDir, "supervisor.pid");
const stopPath = path.join(logsDir, "dev.stop");
const logPath = path.join(logsDir, "dev.log");
const supervisorPath = path.join(root, "scripts", "dev-supervisor.mjs");
const url = "http://localhost:3002/";
const healthUrl = "http://127.0.0.1:3002/"; // Vite binds 0.0.0.0 (IPv4); avoid ::1 stalls

function getSupInfo() {
  try {
    return JSON.parse(readFileSync(pidPath, "utf8"));
  } catch {
    return null;
  }
}

function alive(pid) {
  if (!pid || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function testHttp() {
  return new Promise((resolve) => {
    const started = Date.now();
    const req = http.get(healthUrl, { timeout: 3000 }, (res) => {
      res.resume();
      resolve({
        ok: res.statusCode === 200,
        ms: Date.now() - started,
        code: res.statusCode ?? 0,
      });
    });
    req.once("timeout", () => {
      req.destroy();
      resolve({ ok: false, ms: Date.now() - started, code: 0 });
    });
    req.once("error", () =>
      resolve({ ok: false, ms: Date.now() - started, code: 0 }),
    );
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitHttp(seconds) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if ((await testHttp()).ok) return true;
    await sleep(500);
  }
  return false;
}

function forceKill(pid) {
  try {
    process.kill(pid, "SIGKILL");
  } catch {
    /* already gone */
  }
}

async function start() {
  const info = getSupInfo();
  if (info && alive(info.supervisor)) {
    if (await waitHttp(25)) {
      console.log(
        `already running (supervisor pid=${info.supervisor}) - ${url}`,
      );
      return;
    }
    throw new Error(
      `supervisor pid=${info.supervisor} is alive but ${url} never came up; see ${logPath}`,
    );
  }
  mkdirSync(logsDir, { recursive: true });
  rmSync(stopPath, { force: true });
  const child = spawn(process.execPath, [supervisorPath], {
    cwd: root,
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });
  child.unref();
  console.log(
    `detached supervisor launching (pid=${child.pid}), waiting for ${url} ...`,
  );
  if (!(await waitHttp(30))) {
    throw new Error(`server did not come up within 30s; see log: ${logPath}`);
  }
  const started = getSupInfo();
  console.log(
    `READY ${url} (supervisor pid=${started?.supervisor}, vite pid=${started?.child})`,
  );
  console.log(`log: ${logPath} - stop with: npm run dev:stop`);
}

async function stop() {
  const info = getSupInfo();
  if (!info) {
    if ((await testHttp()).ok) {
      console.log(
        `no supervisor pidfile, but ${url} is responding - an unmanaged 'npm run dev' owns the port; left untouched.`,
      );
    } else {
      console.log("nothing to stop (no supervisor, port down)");
    }
    return;
  }
  mkdirSync(logsDir, { recursive: true });
  writeFileSync(stopPath, "");
  // Graceful first: the supervisor polls the stopfile, kills Vite, exits itself.
  const deadline = Date.now() + 8000;
  while (
    Date.now() < deadline &&
    (alive(info.supervisor) || alive(info.child))
  ) {
    await sleep(300);
  }
  if (alive(info.supervisor)) forceKill(info.supervisor);
  if (alive(info.child)) forceKill(info.child);
  rmSync(stopPath, { force: true });
  rmSync(pidPath, { force: true });
  if (!(await waitHttp(2))) {
    console.log("stopped - supervisor and vite are down, port 3002 free");
  } else {
    console.log(
      `stopped supervisor, but ${url} still responds (another instance owns the port)`,
    );
  }
}

async function status() {
  const info = getSupInfo();
  const supAlive = Boolean(info) && alive(info.supervisor);
  const childAlive = Boolean(info) && alive(info.child);
  const httpResult = await testHttp();
  const supText = supAlive ? `running pid=${info.supervisor}` : "not running";
  const childText = childAlive
    ? `running pid=${info.child}`
    : info
      ? "down (restarting?)"
      : "unknown (no pidfile)";
  const httpText = httpResult.ok ? `200 in ${httpResult.ms}ms` : "DOWN";
  console.log(`supervisor : ${supText}`);
  console.log(`vite child : ${childText}`);
  console.log(`http       : ${httpText}  ${url}`);
  console.log(`log        : ${logPath}`);
  if (!httpResult.ok) process.exit(1);
}

const action = (process.argv[2] ?? "status").toLowerCase();
try {
  if (action === "start") await start();
  else if (action === "stop") await stop();
  else if (action === "status") await status();
  else {
    console.error("usage: node scripts/dev.mjs start|stop|status");
    process.exit(2);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
