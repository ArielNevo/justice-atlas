#!/usr/bin/env python3
"""סרטון ההתמצאות, שלב אחרי שלב (מריצים מתיקיית המאגר):
  assemble.py audio g1-take3 g2-take1 ...   מחבר את הטייקים שנבחרו, כותב timing.json, כתוביות ו-narration.mp3
  assemble.py avatar                        מנפיש את הדיוקן לכל משפט (SadTalker מקומי; הנעילה והתקרה נלקחות ב-run.sh)
  assemble.py final                         מלביש את הדמות על מסכי האתר (bg.mp4 מ-render.mjs) ומייצר את הסרטון והתמונה הפותחת
"""
import json, re, subprocess, sys
from pathlib import Path

G = Path("art/video/guide"); O = Path("art/out/guide"); M = Path("data/media/agent")
ST = Path.home() / "קלוד קוד פרויקטים/עיצובים - טיוטה/tools/sadtalker/run.sh"
LEAD, GAP, TAIL = 0.4, 0.55, 1.0
TEXT = {
    "g1": ["שלום, אני אריאל נבו.", "בדקה הקרובה אראה לכם איך להתמצא באתר."],
    "g2": ["בדף הפתיחה תמצאו שתים־עשרה זכויות.", "לחצו על ציור, ותראו מה הזכות מבטיחה ומי שומר עליה."],
    "g3": ["כדי להכיר את המשרד, היכנסו ליחידות.", "הן מחולקות לשמונה תחומים, ולכל יחידה יש דף משלה."],
    "g4": ["בעמוד האנשים תראו מי מוביל כל יחידה.", "גם כאן הכול מסודר לפי סוגי היחידות."],
    "g5": ["לא יודעים למי לפנות? התחילו ממסעות החיים.", "למשל: קניתם דירה, או פתחתם עסק."],
    "g6": ["מחפשים משהו מסוים? לחצו על החיפוש וכתבו מילה פשוטה, כמו טאבו או ירושה.", "בהצלחה!"],
}


def ff(*a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], check=True)


def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True, check=True).stdout)


def pauses(p):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p), "-af", "silencedetect=noise=-34dB:d=0.16", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    e = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    return list(zip(s, e))


def audio(takes):
    t, lines, cues = LEAD, [], []
    for k in takes:
        src = G / "takes" / f"{k}.wav"; i = k.split("-")[0]; d = dur(src)
        a, b = TEXT[i]
        guess = d * len(a) / (len(a) + len(b))
        # גבול הכתובית נופל על ההפסקה הקרובה ביותר למקום הצפוי
        ps = [p for p in pauses(src) if 0.2 < p[0] < d - 0.2]
        m = min((sum(p) / 2 for p in ps), key=lambda x: abs(x - guess), default=guess)
        lines.append({"id": i, "take": k, "start": round(t, 3), "end": round(t + d, 3)})
        cues += [{"start": round(t, 2), "end": round(t + m, 2), "text": a}, {"start": round(t + m, 2), "end": round(t + d + 0.35, 2), "text": b}]
        t += d + GAP
    total = round(t - GAP + TAIL, 3)
    json.dump({"duration": total, "lines": lines}, open(G / "timing.json", "w"), indent=1)
    json.dump(cues, open("public/agent/cues.json", "w"), ensure_ascii=False, indent=1)
    ts = lambda x: f"00:{int(x // 60):02d}:{x % 60:06.3f}"
    Path("public/agent/captions.vtt").write_text("WEBVTT\n\n" + "\n".join(f"{n}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n" for n, c in enumerate(cues, 1)), encoding="utf-8")
    ins = [x for k in takes for x in ("-i", G / "takes" / f"{k}.wav")]
    flt = ";".join(f"[{n}:a]adelay={int(l['start'] * 1000)}:all=1[a{n}]" for n, l in enumerate(lines))
    flt += ";" + "".join(f"[a{n}]" for n in range(len(lines))) + f"amix=inputs={len(lines)}:normalize=0,apad=whole_dur={total},atrim=0:{total}[o]"
    ff(*ins, "-filter_complex", flt, "-map", "[o]", "-ar", 48000, "-ac", 1, O / "narration.wav")
    ff("-i", O / "narration.wav", "-ac", 1, "-b:a", "96k", M / "narration.mp3")
    print("total", total); [print(c) for c in cues]


def avatar():
    T = json.load(open(G / "timing.json"))
    for l in T["lines"]:
        out = O / f"av-{l['take']}.mp4"
        if out.exists():
            continue
        # השקט שלפני ואחרי כל משפט נכנס לקטע, כדי שהדמות תמשיך לזוז גם בהפסקות
        n = T["lines"].index(l); a = 0 if n == 0 else l["start"] - GAP / 2
        b = T["duration"] if n == len(T["lines"]) - 1 else l["end"] + GAP / 2
        wav = O / f"av-{l['take']}.wav"; tmp = O / f"st-{l['take']}"
        ff("-ss", a, "-t", b - a, "-i", O / "narration.wav", "-ar", 16000, "-ac", 1, wav)
        with open(O / f"av-{l['take']}.log", "w") as log:
            subprocess.run([str(ST), "art/out/managers/42.png", str(wav), str(tmp), "--size", "256"], check=True, stdout=log, stderr=log)
        ff("-i", sorted(tmp.glob("*.mp4"))[0], "-an", "-c:v", "libx264", "-crf", 14, "-pix_fmt", "yuv420p", out)
        print("avatar", l["id"], round(b - a, 2), flush=True)


def final():
    T = json.load(open(G / "timing.json")); L = T["lines"]; ins, parts = [], []
    for n, l in enumerate(L):
        a = 0 if n == 0 else l["start"] - GAP / 2
        b = T["duration"] if n == len(L) - 1 else l["end"] + GAP / 2
        ins += ["-i", O / f"av-{l['take']}.mp4"]
        # כל קטע נמתח או נחתך בדיוק לאורך שלו, כדי שהשפתיים לא ייסחפו
        parts.append(f"[{n + 1}:v]fps=25,crop=iw*0.62:iw*0.62:iw*0.2:ih*0.1,scale=380:380:flags=lanczos,tpad=stop_mode=clone:stop_duration=1,trim=0:{b - a:.3f},setpts=PTS-STARTPTS[v{n}]")
    q = len(L) + 1
    ff("-f", "lavfi", "-i", "color=black:s=380x380,format=gray,geq=lum='clip((189-hypot(X-189.5,Y-189.5))*255,0,255)'", "-frames:v", 1, O / "mask.png")
    flt = ";".join(parts) + ";" + "".join(f"[v{n}]" for n in range(len(L))) + f"concat=n={len(L)}:v=1[f];[f][{q}:v]alphamerge,scale=190:190:flags=lanczos[c];[0:v][c]overlay=25:505:shortest=0[o]"
    ff("-i", O / "bg.mp4", *ins, "-loop", 1, "-i", O / "mask.png", "-i", O / "narration.wav", "-filter_complex", flt, "-map", "[o]", "-map", f"{q + 1}:a",
       "-t", T["duration"], "-c:v", "libx264", "-crf", 27, "-preset", "veryslow", "-g", 125, "-tune", "animation", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "112k", M / "ariel-agent.mp4")
    ff("-ss", 1, "-i", M / "ariel-agent.mp4", "-frames:v", 1, "-quality", 82, M / "poster.webp")
    print("final", dur(M / "ariel-agent.mp4"), (M / "ariel-agent.mp4").stat().st_size // 1024, "KB")


{"audio": lambda: audio(sys.argv[2:]), "avatar": avatar, "final": final}[sys.argv[1]]()
