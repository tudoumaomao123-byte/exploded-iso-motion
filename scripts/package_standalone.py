#!/usr/bin/env python3
"""Inline iso-engine.js into a scene HTML to produce a single offline shareable HTML file."""
import argparse, os, re, sys

SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENGINE_PATH = os.path.join(SKILL_DIR, "templates", "iso-engine.js")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input", help="Source scene HTML")
    ap.add_argument("output", help="Output standalone HTML")
    args = ap.parse_args()

    html = open(args.input, "r", encoding="utf-8").read()
    engine = open(ENGINE_PATH, "r", encoding="utf-8").read()
    pattern = re.compile(r'<script\s+src=["\'][^"\']*iso-engine\.js["\']\s*>\s*</script>', re.I)
    if not pattern.search(html):
        print("ERROR: Could not find <script src=\"...iso-engine.js\"></script> tag.", file=sys.stderr)
        sys.exit(1)
    bundled = pattern.sub(lambda _: f"<script>\n{engine}\n</script>", html, count=1)
    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as f:
        f.write(bundled)
    print(f"Bundled standalone HTML: {args.output} ({len(bundled)//1024} KB)")

if __name__ == "__main__":
    main()
