#!/bin/bash
# אווטאר מדבר מקומי (SadTalker) מתוך הדיוקן המצויר של אריאל וההקלטה המשובטת, בחלקים של כ-4 שניות כדי לשמור על הזיכרון.
# הנעילה של העבודה הכבדה נלקחת בתוך run.sh (heavy_guard). לא משנים כאן את תקרת הזיכרון.
set -e
cd "$(dirname "$0")"
ST="/Users/ariel.nevo/קלוד קוד פרויקטים/עיצובים - טיוטה/tools/sadtalker/run.sh"
IMG="$PWD/../out/managers/42.png"
AUD="$PWD/narration.wav"
SIZE="${SIZE:-256}"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$AUD")
n=$(python3 -c "import math;print(max(1,math.ceil($dur/4.2)))")
len=$(python3 -c "print($dur/$n)")
mkdir -p chunks; list="chunks/list.txt"; : > "$list"
for i in $(seq 0 $((n-1))); do
  if [ ! -f "chunks/v$i.mp4" ]; then
    ss=$(python3 -c "print($i*$len)")
    ffmpeg -v error -y -ss "$ss" -t "$len" -i "$AUD" -ar 16000 -ac 1 "chunks/c$i.wav"
    rm -rf "chunks/out$i"; mkdir -p "chunks/out$i"
    "$ST" "$IMG" "chunks/c$i.wav" "chunks/out$i" --size "$SIZE" > "chunks/sadtalker$i.log" 2>&1
    src=$(ls chunks/out$i/*.mp4 | head -1)
    ffmpeg -v error -y -i "$src" -vf "scale=720:720:flags=lanczos,fps=25" -an -c:v libx264 -crf 20 -pix_fmt yuv420p "chunks/v$i.mp4"
  fi
  echo "file 'v$i.mp4'" >> "$list"
  echo "[avatar] chunk $((i+1))/$n done $(date +%T)"
done
ffmpeg -v error -y -f concat -safe 0 -i "$list" -i "$AUD" -map 0:v -map 1:a -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 112k -shortest ../../data/media/agent/ariel-agent.mp4
echo "done: $(ffprobe -v error -show_entries format=duration -of csv=p=0 ../../data/media/agent/ariel-agent.mp4)s"
