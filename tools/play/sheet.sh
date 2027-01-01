# bash tools/play/sheet.sh out.jpg WxH scale "query1" "query2" ...   Pictures of the proof page, side by side.
T=$(cygpath -m "$TEMP/pk"); O=$1; W=${2%x*}; H=${2#*x}; S=$3; shift 3; i=0; for q in "$@"; do node tools/play/shot.mjs "http://localhost:5210/pennypier/proof.html?$q" $T/_$i.jpg $W $H $S & i=$((i+1)); [ $((i%4)) = 0 ] && wait; done; wait
python - "$T" $i "$O" <<'PY'
import sys
from PIL import Image
T,n,o=sys.argv[1],int(sys.argv[2]),sys.argv[3]; im=[Image.open(f'{T}/_{k}.jpg') for k in range(n)]; W=sum(i.width for i in im); s=Image.new('RGB',(W,im[0].height)); x=0
for i in im: s.paste(i,(x,0)); x+=i.width
s.save(o,quality=88)
PY
