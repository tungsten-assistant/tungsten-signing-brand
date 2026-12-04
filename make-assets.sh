#!/bin/sh
# Rebuild the signing server's brand images from the Tungsten logo in src/.
# The logo paths come from https://tungstenmedia.co.uk/icons/tungsten-brand-white.svg. The whole logo is
# one colour: white on dark, #111111 on light (Simon, 16 Nov 2026). The website file still has a gradient "t".
# Needs Typst, sips and Python 3. Output goes to assets/, which the Dockerfile copies into the image.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
out="$here/assets"; mkdir -p "$out"
render() { # name width height background source padding
	typst compile --root "$here" --format png --ppi 72 \
		--input w="$2" --input h="$3" --input bg="$4" --input src="/src/$5" --input pad="$6" \
		"$here/src/asset.typ" "$out/$1"
}
# Wide logos on light pages and in emails (ratio of the logo is 4.574:1).
render logo.png 915 200 none tungsten-logo-dark.svg 0
# Square marks and icons: white on near-black.
for s in 16 32 48; do render "mark-$s.png" "$s" "$s" "#111111" tungsten-mark-white.svg "$(echo "$s/5" | bc)"; done
for s in 180 192 512; do render "icon-$s.png" "$s" "$s" "#111111" tungsten-logo-white.svg "$(echo "$s/8" | bc)"; done
render opengraph.png 1200 630 "#111111" tungsten-logo-white.svg 360
sips -s format jpeg "$out/opengraph.png" --out "$out/opengraph.jpg" >/dev/null && rm "$out/opengraph.png"
# favicon.ico holds the three marks as PNG images.
python3 - "$out" <<'PY'
import struct, sys
from pathlib import Path
out = Path(sys.argv[1])
images = [(s, (out / f"mark-{s}.png").read_bytes()) for s in (16, 32, 48)]
offset = 6 + 16 * len(images)
head, body = struct.pack("<HHH", 0, 1, len(images)), b""
for size, png in images:
    head += struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(png), offset + len(body))
    body += png
(out / "favicon.ico").write_bytes(head + body)
PY
echo "Brand images written to $out"
