# one frame per second contact sheet + audio numbers for a rendered mp4: bash review.sh <mp4> <tag>
set -e
V=$1; TAG=$2
rm -rf out/rev-$TAG && mkdir -p out/rev-$TAG
ffmpeg -v error -i "$V" -vf "fps=2,scale=480:-1" out/rev-$TAG/f%03d.jpg
python - "$TAG" <<'PY'
import sys,glob
from PIL import Image, ImageDraw
tag=sys.argv[1]; fs=sorted(glob.glob(f"out/rev-{tag}/f*.jpg")); ims=[Image.open(f) for f in fs]; w,h=ims[0].size; cols=6
rows=(len(ims)+cols-1)//cols; S=Image.new("RGB",(cols*(w+6)+6,rows*(h+22)+6),(40,40,40)); d=ImageDraw.Draw(S)
for i,im in enumerate(ims):
    x,y=6+(i%cols)*(w+6),6+(i//cols)*(h+22); S.paste(im,(x,y)); d.text((x+3,y+h+4),f"{i*0.5:.1f}s",fill=(220,220,220))
S.save(f"out/sheet-{tag}.jpg",quality=82); print(f"out/sheet-{tag}.jpg", len(ims))
PY
ffmpeg -hide_banner -i "$V" -map 0:a -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume"
ffmpeg -hide_banner -i "$V" -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:|LRA:)" | tail -3
ffmpeg -hide_banner -i "$V" -map 0:a -af silencedetect=noise=-45dB:d=0.4 -f null - 2>&1 | grep -E "silence_(start|end)" || echo "no silence over 0.4 s"
