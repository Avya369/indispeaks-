#!/usr/bin/env python3
"""Bundle the modular frontend into one self-contained HTML file (dist/indispeaks.html).

Why: ES modules do not load from file:// and some hosts only accept a single page.
The bundle has no backend (API base is empty), so it always runs in demo mode.
Usage: python3 tools/bundle.py [--artifact]
  --artifact  also add the hosting meta tag and trim to what an embedded page needs.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONT = ROOT / "frontend"
ORDER = ["config", "strings-more", "i18n", "analyzer", "demo", "learn", "store", "speech", "api", "app"]


def strip_module_syntax(src: str, name: str) -> str:
    # one-line imports only (the sources are written that way)
    src = re.sub(r"^import\s+.*?from\s+['\"].*?['\"];\s*$", "", src, flags=re.M)
    src = re.sub(r"^export\s+(const|let|function|async function|class)\s", r"\1 ", src, flags=re.M)
    if re.search(r"^\s*(import|export)\s", src, flags=re.M):
        raise SystemExit(f"unhandled import/export left in {name}.js")
    return f"// ---- {name}.js ----\n{src.strip()}\n"


def main() -> None:
    artifact = "--artifact" in sys.argv
    js = "\n".join(strip_module_syntax((FRONT / "js" / f"{n}.js").read_text(encoding="utf-8"), n) for n in ORDER)
    css = (FRONT / "css" / "styles.css").read_text(encoding="utf-8")
    html = (FRONT / "index.html").read_text(encoding="utf-8")

    html = html.replace('<link rel="stylesheet" href="css/styles.css">', f"<style>\n{css}\n</style>")
    html = re.sub(r"<script>window\.INDISPEAKS_API_BASE.*?</script>", "<script>window.INDISPEAKS_API_BASE = '';</script>", html, flags=re.S)
    html = html.replace('<script type="module" src="js/app.js"></script>', f"<script>\n(function () {{\n'use strict';\n{js}\n}})();\n</script>")
    if artifact:
        # The host wraps the page in its own doctype/head/body, so emit a fragment.
        head = re.search(r"<head>(.*?)</head>", html, re.S).group(1)
        head = re.sub(r"\s*<meta charset.*?>|\s*<meta name=\"viewport\".*?>|\s*<meta name=\"theme-color\".*?>|\s*<link rel=\"preconnect\".*?>", "", head)
        body = re.search(r"<body>(.*?)</body>", html, re.S).group(1)
        html = '<meta name="claude:viewport-fit-sides" content="cover">' + head + body

    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    target = out / ("indispeaks.artifact.html" if artifact else "indispeaks.html")
    target.write_text(html, encoding="utf-8")
    print(f"wrote {target} ({target.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
