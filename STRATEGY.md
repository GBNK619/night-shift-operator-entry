# Strategy

## Readable at sleeve size first

The brief is judged head to head on clarity, composition, legibility and
memorable style, and a patch lives or dies at small size. So the design
spends its pixels on one chunky focal emblem — a cream robot head with a
dark visor and two large amber eyes — centred inside a single big circle.
Everything else (crescent moon, orbit ring with a small satellite, three
retro stripes, stitched rim) supports that silhouette without competing
with it. If the image is shrunk to a thumbnail, the ring, the head and the
two eyes still read instantly.

## Flat screen-print palette

Six flat colours on deep navy: cream, teal, orange, coral, gold and amber.
No gradients, no photographic texture. Flat shapes compress to a small PNG,
keep edges crisp at any size, and match the mid-century screen-print look
the brief welcomes. Contrast is deliberate: light emblem on dark field,
dark lettering on a burnt-orange ribbon.

## Lettering that cannot misspell

Both lines of text are drawn from a hand-defined 5x7 bitmap glyph set
scaled up in whole pixels, so every letter is blocky, evenly spaced and
exactly spelled. The main line sits on a straight ribbon across the lower
patch — straight beats curved for legibility — and the smaller line above
the robot names the operator's nature. A runtime check rejects any text
outside capital letters and spaces.

## Deterministic, dependency-free rendering

The program draws into an RGB pixel buffer with small primitive helpers
(circles, ellipses, rounded rectangles, polygons, dashed orbit segments,
clipping to the inner circle) and encodes the PNG itself: CRC32 table,
IHDR/IDAT/IEND chunks, zlib deflate at level 9. No assets, no fonts, no
randomness, no network. Two runs produce byte-identical output, and the
program asserts the PNG signature, the 1024x1024 dimensions and the
1 MiB cap before finishing.
