#!/usr/bin/env python3
"""Measure production JS bundle size for the Citadel Vite app.

Runs `npm run build` in the current working directory, then reports gzip
and raw sizes of dist assets as JSON on stdout. Deterministic for a given
tree (vite output is content-addressed); gzip level 9, no timestamps in
the measured bytes (we compress in-memory, we do not read .gz files).
"""

import gzip
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path


def main() -> int:
    start = time.time()
    npm = shutil.which("npm") or shutil.which("npm.cmd") or "npm"
    proc = subprocess.run(
        [npm, "run", "build"],
        capture_output=True,
        text=True,
        timeout=290,
    )
    build_seconds = round(time.time() - start, 3)
    if proc.returncode != 0:
        print(
            json.dumps(
                {
                    "build_passed": 0,
                    "total_js_gzip_bytes": 0,
                    "total_js_bytes": 0,
                    "largest_js_chunk_bytes": 0,
                    "js_chunk_count": 0,
                    "css_bytes": 0,
                    "build_seconds": build_seconds,
                    "stderr_tail": proc.stderr[-2000:],
                    "stdout_tail": proc.stdout[-2000:],
                }
            )
        )
        return 0

    dist = Path("dist")
    js_files = sorted(dist.rglob("*.js"))
    css_files = sorted(dist.rglob("*.css"))

    total_js = 0
    total_gzip = 0
    largest = 0
    for f in js_files:
        data = f.read_bytes()
        total_js += len(data)
        total_gzip += len(gzip.compress(data, compresslevel=9, mtime=0))
        largest = max(largest, len(data))

    css_bytes = sum(f.stat().st_size for f in css_files)

    print(
        json.dumps(
            {
                "build_passed": 1,
                "total_js_gzip_bytes": total_gzip,
                "total_js_bytes": total_js,
                "largest_js_chunk_bytes": largest,
                "js_chunk_count": len(js_files),
                "css_bytes": css_bytes,
                "build_seconds": build_seconds,
            }
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
