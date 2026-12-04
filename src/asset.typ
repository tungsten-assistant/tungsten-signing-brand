// Renders one brand image for the signing server. make-assets.sh calls this once per file.
#let k = sys.inputs
#let w = float(k.w) * 1pt
#let h = float(k.h) * 1pt
#let pad = float(k.at("pad", default: "0")) * 1pt
#set page(width: w, height: h, margin: 0pt, fill: if k.bg == "none" { none } else { rgb(k.bg) })
#place(center + horizon, box(width: w - 2 * pad, height: h - 2 * pad,
  image(k.src, width: 100%, height: 100%, fit: "contain")))
