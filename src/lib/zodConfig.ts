// @context: Zod global configuration — imported first from main.tsx
// @purpose: Enable jitless mode so Zod never probes `new Function("")`.
//           That probe trips the production CSP (script-src without
//           'unsafe-eval' reports an eval violation on every page).
//           Jitless uses the AST interpreter instead of codegen; our
//           schemas are small form validators, so the perf cost is nil.

import { z } from "zod";

z.config({ jitless: true });
