#!/usr/bin/env python3
"""Run a list of image jobs through ChatGPT (Codex CLI, gpt-image), one at a time.
jobs.json: [{"name": "...", "out": "art/out/x.png", "prompt_file": "...", "refs": ["..."]}]
Skips jobs whose output already exists. Uses generate() from the illustrated-deck skill,
which takes only the path Codex reports (safe when other sessions run Codex too)."""
import json, os, signal, sys
from pathlib import Path
sys.path.insert(0, str(Path.home() / ".claude/skills/illustrated-deck/scripts"))
from gen_images_codex import generate  # noqa: E402


os.dup2(os.open(os.devnull, os.O_RDONLY), 0)  # Codex waits forever on an open stdin


def _late(*_):
    raise TimeoutError


signal.signal(signal.SIGALRM, _late)
LIMIT = 240  # seconds; a normal image takes 50-100

style = Path("art/style.txt").read_text(encoding="utf-8").strip()
jobs = json.load(open(sys.argv[1], encoding="utf-8"))
only = set(sys.argv[2:])
for j in jobs:
    if only and j["name"] not in only:
        continue
    out = Path(j["out"])
    if out.exists():
        print("SKIP   " + j["name"], flush=True); continue
    prompt = Path(j["prompt_file"]).read_text(encoding="utf-8").strip() + "\n\n" + style
    ok, msg = False, ""
    for attempt in range(2):
        try:
            signal.alarm(LIMIT)
            ok, msg = generate(prompt, out, j.get("refs", []))
        except Exception as e:  # a hung Codex run must not stop the rest of the list
            ok, msg = False, type(e).__name__
        finally:
            signal.alarm(0)
        if ok: break
    print(("OK     " if ok else "FAILED ") + j["name"] + ": " + msg, flush=True)
