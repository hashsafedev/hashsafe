# render + master: bash master.sh  ->  out/trailer.mp4 (1920x1080 30 fps, audio at -16.5 LUFS target, -1.5 dBTP)
set -e
npx remotion render src/index.ts Trailer out/trailer-raw.mp4 --concurrency=8 --log=error
J=$(ffmpeg -hide_banner -i out/trailer-raw.mp4 -map 0:a -af loudnorm=I=-16.5:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
LN=$(python -c "
import json,sys; j=json.loads(sys.argv[1])
print(f\"loudnorm=I=-16.5:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true\")" "$J")
ffmpeg -v error -y -i out/trailer-raw.mp4 -map 0:v -map 0:a -map_metadata -1 -map_chapters -1 -c:v copy -af "$LN,aresample=48000" -c:a aac -b:a 256k -movflags +faststart out/trailer.mp4
ls -la out/trailer.mp4
