"""DUGAZI in Anton as one SVG path, for the footer's extruded chrome word (three's SVGLoader + ExtrudeGeometry).

    python scripts/glyphs.py            (pip install fonttools brotli; run `npm run dev` once so next/font caches Anton)

Writes public/assets/footer/dugazi.json: {"d": path (y down, cap top at 0), "w": advance width, "h": cap height} in
font units. Kerning pairs from GPOS are applied when the font has them.
"""
import glob
import json
import os

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

WORD = "DUGAZI"
TRACK = 0.02  # extra letter spacing, em
ROOT = os.path.join(os.path.dirname(__file__), "..")


def anton():
    for f in glob.glob(os.path.join(ROOT, ".next", "**", "*.woff2"), recursive=True):
        t = TTFont(f)
        cmap = t.getBestCmap()
        if t["name"].getDebugName(1) == "Anton" and all(ord(c) in cmap for c in WORD):
            return t
    raise SystemExit("Anton not found in .next: run `npm run dev` and open the site once")


def kerning(font):
    """Pair kerning from GPOS PairPos format 1 (glyph pairs) and 2 (class pairs)."""
    pairs = {}
    if "GPOS" not in font:
        return pairs
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for st in lookup.SubTable:
            st = getattr(st, "ExtSubTable", st)
            if getattr(st, "LookupType", 0) != 2:
                continue
            first = st.Coverage.glyphs
            if st.Format == 1:
                for g, ps in zip(first, st.PairSet):
                    for r in ps.PairValueRecord:
                        if r.Value1 and getattr(r.Value1, "XAdvance", 0):
                            pairs.setdefault((g, r.SecondGlyph), r.Value1.XAdvance)
            else:
                c1, c2 = st.ClassDef1.classDefs, st.ClassDef2.classDefs
                for g in first:
                    rec = st.Class1Record[c1.get(g, 0)]
                    for g2, k in list(c2.items()) + []:
                        v = rec.Class2Record[k].Value1
                        if v and getattr(v, "XAdvance", 0):
                            pairs.setdefault((g, g2), v.XAdvance)
    return pairs


def main():
    font = anton()
    cmap, gs = font.getBestCmap(), font.getGlyphSet()
    cap = font["OS/2"].sCapHeight
    em = font["head"].unitsPerEm
    kern = kerning(font)
    names = [cmap[ord(c)] for c in WORD]
    pen = SVGPathPen(gs)
    x = 0
    for i, n in enumerate(names):
        gs[n].draw(TransformPen(pen, (1, 0, 0, -1, x, cap)))  # y down, cap line at 0
        x += gs[n].width + TRACK * em
        if i + 1 < len(names):
            x += kern.get((n, names[i + 1]), 0)
    x -= TRACK * em
    out = os.path.join(ROOT, "public", "assets", "footer", "dugazi.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w") as f:
        json.dump({"d": pen.getCommands(), "w": round(x), "h": cap}, f)
    print("wrote", out, round(x), "x", cap)


if __name__ == "__main__":
    main()
