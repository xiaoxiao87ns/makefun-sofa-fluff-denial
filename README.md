# Sofa Fluff Denial: Pairwise Image Judge

[![make.fun · u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1.svg)](https://make.fun/bounty/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)
[![rank](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1/xiaoxiao87ns/makefun-sofa-fluff-denial/rank.svg)](https://make.fun/bounty/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)
[![reward](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1/xiaoxiao87ns/makefun-sofa-fluff-denial/reward.svg)](https://make.fun/bounty/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)

A golden retriever sits up straight and proud in the middle of a
burst-open sofa, stuffing everywhere, wearing a tilted halo and an
"I did nothing" face: eyes cast sideways, brows raised. Flat
editorial-comic style with bold outlines — warm yellow living-room
wall, teal sofa torn open on both sides of the dog, white fluff
tufts stuck to its ear and shoulder and scattered across the rug.

Bounty: [Sofa Fluff Denial: Pairwise Image Judge](https://make.fun/bounty/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)

## How it works

`main.ts` rasterizes the whole scene procedurally in pure Node.js
standard library (`node:zlib` / `node:fs` / `node:path` only, no
network, no dependencies). It implements its own drawing primitives
— filled ellipses, rounded rectangles, polygons, cubic-Bezier
outlines, thick strokes — on a 2048x2048 canvas (2x supersampling),
then box-downsamples to the final 1024x1024 image and encodes the
PNG by hand (zlib deflate + CRC32 chunks). The supersampling keeps
the comic outlines smooth with no staircase aliasing.

Composition candidates and the v1 -> v2 -> v3 revision notes are in
[docs/candidates.md](docs/candidates.md). The final render is in
[screenshots/entry.png](screenshots/entry.png).

## Run locally

Node.js standard library only:

```sh
node main.ts
```

Writes `entry.png` (1024x1024) to `$MAKEFUN_OUTPUT_DIR`, or to
`./output/` when that variable is unset.
