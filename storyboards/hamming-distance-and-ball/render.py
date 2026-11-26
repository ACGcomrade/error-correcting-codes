"""Render the editable SVG and matching PNG from the same drawing primitives."""
from pathlib import Path
from itertools import combinations
from math import cos, sin, radians
from html import escape
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent
W, H, SCALE = 1400, 780, 2
PAPER, INK, MUTED = '#fffefa', '#202424', '#656b69'
SOFT, LINE, ACCENT = '#f5f3ec', '#9b9e97', '#b79860'
image = Image.new('RGB', (W * SCALE, H * SCALE), PAPER)
draw = ImageDraw.Draw(image)
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title description">',
       '<title id="title">Hamming distance and Hamming ball</title>',
       '<desc id="description">A four-bit example with radius two. On the left, 1010 and 0110 differ at two positions. On the right, the ball contains the center 1010, all four words one flip away in its interior, and all six words two flips away on the included boundary. The circle is a schematic set boundary, not a Euclidean metric.</desc>']

def box(x, y, w, h, fill, stroke=None, radius=0, width=1):
    svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke or "none"}" stroke-width="{width}"/>')
    draw.rounded_rectangle(tuple(round(v * SCALE) for v in (x, y, x+w, y+h)), radius=round(radius*SCALE), fill=fill, outline=stroke, width=round(width*SCALE))

def circle(x, y, r, fill, stroke=None, width=1):
    svg.append(f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{r}" fill="{fill}" stroke="{stroke or "none"}" stroke-width="{width}"/>')
    draw.ellipse(tuple(round(v*SCALE) for v in (x-r, y-r, x+r, y+r)), fill=fill, outline=stroke, width=round(width*SCALE))

def text(x, y, value, size=18, color=INK, anchor='start', bold=False):
    svg.append(f'<text x="{x}" y="{y}" font-family="Arial, Helvetica, sans-serif" font-size="{size}" font-weight="{600 if bold else 400}" text-anchor="{anchor}" fill="{color}">{escape(value)}</text>')
    face = '/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf'
    font = ImageFont.truetype(face, round(size*SCALE))
    draw.text((x*SCALE, y*SCALE), value, font=font, fill=color, anchor={'start':'ls', 'middle':'ms', 'end':'rs'}[anchor])

def word(bits, x, y, gap=25, radius=9, backing=None, outline=None, flips=None):
    svg.append(f'<g data-word="{"".join(map(str,bits))}" data-flips="{flips if flips is not None else ""}">')
    if backing:
        box(x-59, y-21, 118, 42, backing, outline, 12, 1.5)
    for i, bit in enumerate(bits):
        circle(x+(i-1.5)*gap, y, radius, INK if bit else PAPER, INK, 1.3)
    svg.append('</g>')

box(0, 0, W, H, PAPER)
text(72, 62, '4-BIT EXAMPLE', 14, MUTED)
text(72, 108, 'Hamming distance', 30, bold=True)
text(72, 144, 'Compare the positions that change.', 19, MUTED)
text(704, 62, 'RADIUS  t = 2', 14, MUTED)
text(704, 108, 'Hamming ball', 30, bold=True)
text(704, 144, 'Every word within 2 flips of the center.', 19, MUTED)

# Left: two aligned words; only the differing positions receive emphasis.
center = (1, 0, 1, 0)
received = (0, 1, 1, 0)
assert sum(a != b for a,b in zip(center,received)) == 2
for x in (202, 280):
    box(x-26, 272, 52, 178, '#f1eadc', '#d8c6a5', 26)
text(72, 309, 'Center', 18, MUTED)
text(72, 431, 'Changed', 18, MUTED)
word(center, 319, 302, gap=78, radius=18)
word(received, 319, 424, gap=78, radius=18)
text(319, 518, '2 flips', 28, bold=True, anchor='middle')
text(319, 552, 'Hamming distance = 2', 19, MUTED, 'middle')

# Right: enumerate the whole ball, rather than a selection of examples.
cx, cy, radius = 1035, 420, 225
circle(cx, cy, radius, SOFT, LINE, 1.6)
shells = {d: [] for d in range(3)}
for d in shells:
    for indices in combinations(range(4), d):
        bits = tuple(bit ^ int(i in indices) for i,bit in enumerate(center))
        shells[d].append(bits)
assert sum(map(len, shells.values())) == 11
assert len({b for shell in shells.values() for b in shell}) == 11

# Six words on the included boundary, kept horizontal and clear of the line.
for bits, angle in zip(shells[2], (-150, -90, -30, 30, 90, 150)):
    x, y = cx+radius*cos(radians(angle)), cy+radius*sin(radians(angle))
    word(bits, x, y, backing='#f1eadc' if bits == received else PAPER,
         outline=ACCENT if bits == received else None, flips=2)
text(cx, 164, '2 flips', 16, MUTED, 'middle')

# Four interior words at distance one, plus the original word itself.
for bits, (dx, dy) in zip(shells[1], ((0,-126), (124,0), (0,126), (-124,0))):
    word(bits, cx+dx, cy+dy, flips=1)
text(cx, cy-92, '1 flip', 16, MUTED, 'middle')
box(cx-61, cy-26, 122, 82, '#e9e7dc', radius=12)
word(center, cx, cy, gap=27, radius=10, flips=0)
text(cx, cy+42, 'Center · 0 flips', 14, MUTED, 'middle')

text(1035, 706, 'flips ≤ t', 21, INK, 'middle')
circle(82, 703, 8, INK, INK)
text(101, 709, '1', 16, MUTED)
circle(149, 703, 8, PAPER, INK)
text(168, 709, '0', 16, MUTED)
text(72, 747, 'The circle represents a set of words. Spacing is schematic; the boundary is included.', 16, MUTED)
svg.append('</svg>')
(OUT/'diagram.svg').write_text('\n'.join(svg)+'\n')
image.save(OUT/'diagram.png')
print('Rendered diagram.svg and diagram.png; verified all 11 words in B(1010, 2).')
