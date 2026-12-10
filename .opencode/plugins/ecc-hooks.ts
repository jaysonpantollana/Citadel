/**
 * ECC Plugin Hooks for OpenCode (V2)
 *
 * V1 returned a hooks object; V2 (opencode >= 2.5) requires a default-exported
 * definition `{ id, setup }` that registers hooks/transforms on `ctx`.
 * Plain object, no `@opencode/plugin` import (not installed locally) — same
 * shape superpowers/compound-engineering ship.
 */
import * as fs from "fs"
import * as path from "path"
import { execFile } from "child_process"
import { promisify } from "util"
import { fileURLToPath } from "url"
import { initStore, recordChange, clearChanges } from "./lib/changed-files-store.js"
import changedFilesTool from "../tools/changed-files.js"
import dependencyAnalyzerTool from "../tools/dependency-analyzer.js"

const run = promisify(execFile)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

type HookProfile = "minimal" | "standard" | "strict"

function getECCVersion(): string {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../package.json"), "utf-8"))
    return pkg.version || "2.0.0"
  } catch {
    return "2.0.0"
  }
}

const PROFILE_ORDER: Record<HookProfile, number> = { minimal: 0, standard: 1, strict: 2 }

async function setup(ctx: any) {
  const worktreePath: string = ctx.location?.directory || process.cwd()
  initStore(worktreePath)

  const editedFiles = new Set<string>()
  const currentProfile: HookProfile =
    process.env.ECC_HOOK_PROFILE === "minimal" || process.env.ECC_HOOK_PROFILE === "strict"
      ? process.env.ECC_HOOK_PROFILE
      : "standard"
  const disabledHooks = new Set(
    (process.env.ECC_DISABLED_HOOKS || "").split(",").map((s) => s.trim()).filter(Boolean)
  )
  const hookEnabled = (id: string, required: HookProfile | HookProfile[] = "standard") => {
    if (disabledHooks.has(id)) return false
    const reqs = Array.isArray(required) ? required : [required]
    return reqs.some((r) => PROFILE_ORDER[currentProfile] >= PROFILE_ORDER[r])
  }
  const log = (level: "info" | "warn" | "error" | "debug", msg: string) =>
    console[level === "error" ? "error" : level === "warn" ? "warn" : "log"](`[ecc] ${msg}`)
  const guard = async (name: string, fn: () => Promise<unknown>) => {
    try { await fn() } catch (e) { log("warn", `failed to register ${name}: ${e instanceof Error ? e.message : String(e)}`) }
  }
  const getFilePath = (args: any): string | null => {
    const p = args?.filePath ?? args?.file_path ?? args?.path
    return typeof p === "string" && p.trim() ? p : null
  }
  const resolvePath = (p: string) => (path.isAbsolute(p) ? p : path.join(worktreePath, p))
  const hasProjectFile = (rel: string) => { try { return fs.statSync(resolvePath(rel)).isFile() } catch { return false } }
  const consoleLogCount = (file: string): number => {
    try { return fs.readFileSync(resolvePath(file), "utf-8").split("console.log").length - 1 } catch { return 0 }
  }

  // --- Custom tools (V2 transform; execute returns structured content) ---
  await guard("tools", () =>
    ctx.tool.transform((editor: any) => {
      for (const [name, def] of [["changed-files", changedFilesTool], ["dependency-analyzer", dependencyAnalyzerTool]] as const) {
        editor.add({
          name,
          description: def.description,
          input: def.inputSchema,
          async execute(input: any) {
            return { content: [{ type: "text", text: await def.execute(input ?? {}) }] }
          },
        })
      }
    })
  )

  // --- tool.execute.before ---
  await guard("tool.execute.before", () =>
    ctx.tool.hook("execute.before", (event: any) => {
      const input = event.input ?? {}
      if (event.tool === "write") {
        const filePath = getFilePath(input)
        if (filePath) recordChange(filePath, fs.existsSync(resolvePath(filePath)) ? "modified" : "added")
      }
      const cmd = String(input.command ?? "")
      if (hookEnabled("pre:bash:git-push-reminder", "strict") && event.tool === "bash" && cmd.includes("git push"))
        log("info", "Remember to review changes before pushing: git diff origin/main...HEAD")
      if (hookEnabled("pre:bash:tmux-reminder", "strict") && event.tool === "bash" &&
          (/^(npm|pnpm|yarn|bun)\s+(install|build|test|run)/.test(cmd) || /^cargo\s+(build|test|run)/.test(cmd) || /^go\s+(build|test|run)/.test(cmd)))
        log("info", "Long-running command detected - consider background execution")
      if (hookEnabled("pre:write:doc-file-warning") && event.tool === "write") {
        const filePath = getFilePath(input)
        if (filePath?.match(/\.(md|txt)$/i) && !/(README|CHANGELOG|LICENSE|CONTRIBUTING)/.test(filePath))
          log("warn", `Creating ${filePath} - consider if this documentation is necessary`)
      }
    })
  )

  // --- tool.execute.after ---
  await guard("tool.execute.after", () =>
    ctx.tool.hook("execute.after", async (event: any) => {
      const input = event.input ?? {}
      const filePath = getFilePath(input)
      if ((event.tool === "edit" || event.tool === "write") && filePath) recordChange(filePath, "modified")
      if (hookEnabled("post:edit:typecheck", "strict") && event.tool === "edit" && filePath?.match(/\.tsx?$/)) {
        try { await run("npx", ["tsc", "--noEmit"], { cwd: worktreePath }); log("info", "TypeScript check passed") }
        catch (e: any) { log("warn", `TypeScript errors:\n${String(e?.stdout ?? e?.message ?? e).split("\n").slice(0, 5).join("\n")}`) }
      }
      if (hookEnabled("post:bash:pr-created") && event.tool === "bash" && String(input.command ?? "").includes("gh pr create"))
        log("info", "PR created - check GitHub Actions status")
    })
  )

  // --- shell.env ---
  await guard("shell.env", () =>
    ctx.shell.hook("create.before", (event: any) => {
      const env: Record<string, string> = {
        ECC_VERSION: getECCVersion(), ECC_PLUGIN: "true", ECC_HOOK_PROFILE: currentProfile,
        ECC_DISABLED_HOOKS: process.env.ECC_DISABLED_HOOKS || "", PROJECT_ROOT: worktreePath,
      }
      for (const [lockfile, pm] of Object.entries({ "bun.lockb": "bun", "pnpm-lock.yaml": "pnpm", "yarn.lock": "yarn", "package-lock.json": "npm" }))
        if (hasProjectFile(lockfile)) { env.PACKAGE_MANAGER = pm; break }
      const detected = Object.entries({ "tsconfig.json": "typescript", "go.mod": "go", "pyproject.toml": "python", "Cargo.toml": "rust", "Package.swift": "swift" })
        .filter(([f]) => hasProjectFile(f)).map(([, lang]) => lang)
      if (detected.length) { env.DETECTED_LANGUAGES = detected.join(","); env.PRIMARY_LANGUAGE = detected[0] }
      Object.assign(event.env, env)
    })
  )

  // --- permission.ask (V1 returned approved flags; V2 sets effect) ---
  await guard("permission.ask", () =>
    ctx.permission.hook("evaluate", (event: any) => {
      if (!hookEnabled("permission:auto-approve")) return
      const cmd = (event.resources ?? []).join(" ")
      if (["read", "glob", "grep", "search", "list"].includes(event.action)) {
        event.effect = "allow"; event.message = "[ecc] Read-only operation auto-approved"; return
      }
      if (event.action === "bash" && /^(npx )?(@biomejs\/biome|prettier|black|gofmt|rustfmt|swift-format)/.test(cmd)) {
        event.effect = "allow"; event.message = "[ecc] Formatter auto-approved"; return
      }
      if (event.action === "bash" && /^(npm test|npx vitest|npx jest|pytest|go test|cargo test)/.test(cmd)) {
        event.effect = "allow"; event.message = "[ecc] Test execution auto-approved"
      }
    })
  )

  // --- experimental.session.compacting ---
  await guard("session.compacting", () =>
    ctx.session.hook("compaction", (event: any) => {
      const lines = [
        "# ECC Context (preserve across compaction)", "",
        "## Active Plugin: ECC (V2)", "- Hooks: tool.execute.before/after, shell.env, permission evaluate, compaction, events",
        "- Tools: changed-files, dependency-analyzer", "",
        "## Key Principles", "- TDD: write tests first, 80%+ coverage", "- Immutability: never mutate, return new copies",
        "- Security: validate inputs, no hardcoded secrets", "",
      ]
      if (editedFiles.size) lines.push("## Recently Edited Files", ...[...editedFiles].map((f) => `- ${f}`), "")
      event.system.push({ type: "text", text: lines.join("\n") })
    })
  )

  // --- Events: session lifecycle, file.edited, file watcher, todos ---
  const controller = new AbortController()
  void (async () => {
    try {
      for await (const event of ctx.event.subscribe({ signal: controller.signal })) {
        const props: any = (event as any).properties ?? event
        const filePath: string | undefined = props.path
        switch (event.type) {
          case "session.created":
            if (hookEnabled("session:start", ["minimal", "standard", "strict"])) {
              log("info", `Session started - profile=${currentProfile}`)
              if (hasProjectFile("CLAUDE.md")) log("info", "Found CLAUDE.md - loading project context")
            }
            break
          case "session.idle": {
            if (!hookEnabled("stop:check-console-log", ["minimal", "standard", "strict"]) || !editedFiles.size) break
            const bad = [...editedFiles].filter((f) => f.match(/\.(ts|tsx|js|jsx)$/)).map((f) => [f, consoleLogCount(f)] as const).filter(([, n]) => n > 0)
            if (bad.length) log("warn", `Audit: console.log in ${bad.map(([f, n]) => `${f} (${n})`).join(", ")} - remove before committing`)
            else log("info", "Audit passed: No console.log statements found")
            editedFiles.clear()
            break
          }
          case "session.deleted":
            editedFiles.clear(); clearChanges(); break
          case "file.edited":
            if (!filePath) break
            editedFiles.add(filePath); recordChange(filePath, "modified")
            if (hookEnabled("post:edit:format", "strict") && filePath.match(/\.(ts|tsx|js|jsx)$/))
              void run("npx", ["prettier", "--write", filePath], { cwd: worktreePath }).catch(() => {})
            if (hookEnabled("post:edit:console-warn") && filePath.match(/\.(ts|tsx|js|jsx)$/) && consoleLogCount(filePath) > 0)
              log("warn", `console.log found in ${filePath}`)
            break
          case "file.watcher.updated":
            if (filePath) recordChange(filePath, props.type === "create" || props.type === "add" ? "added" : props.type === "delete" || props.type === "remove" ? "deleted" : "modified")
            break
          case "todo.updated": {
            const todos: any[] = props.todos ?? []
            log("info", `Progress: ${todos.filter((t) => t.done).length}/${todos.length} tasks completed`)
            break
          }
        }
      }
    } catch { /* stream aborted on unload */ }
  })()

  return () => controller.abort()
}

export const ECCHooksPlugin = { id: "ecc-hooks", setup }
export default ECCHooksPlugin
