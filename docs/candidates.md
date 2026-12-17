# Composition candidates and revision notes

The bounty is judged pairwise, weighted: subject accuracy > comedy
clarity > expression charm > narrative > neatness. The scene must
read at thumbnail size: golden retriever + burst sofa + innocent
face. All candidates below were considered before drawing; the
chosen one was then iterated over three rendered versions, each
inspected visually (full size and at 200px).

## Candidates considered

1. **Centered hero, halo (chosen).** Dog sits dead-center, chest out,
   head high, filling most of the frame height. One single "innocent"
   signal: a tilted gold halo. Eyes cast sideways, brows raised.
   Sofa tears symmetrically left and right behind the dog so the
   explosion frames the subject. Warm yellow wall / teal sofa /
   orange-gold fur gives three-way color separation at thumbnail
   size. The halo is the largest, simplest shape that says
   "I did nothing" in one glance.
2. **Whistle-and-look-away.** Same pose, but the innocence signal is
   two musical notes by the muzzle plus a three-quarter head turn.
   Rejected: notes are small shapes that vanish at 200px, and a
   turned head risks losing the direct, readable face that carries
   the expression charm. One big signal beats two small ones.
3. **Wide chaos tableau.** Dog smaller at center-left, sofa wreckage
   spread across the whole width, extra props (chewed cushion on the
   floor, lamp knocked over). Rejected: more narrative clutter but a
   weaker subject; in pairwise judging the bigger, cleaner subject
   wins, and extra props compete with the fluff burst. Kept only two
   floor fabric scraps as dressing.

## v1 -> v2 change

v1 rendered correctly but had four visible problems when inspected:

- The cream chest patch was a long oval reaching almost to the
  paws, reading like a penguin belly, with the front legs floating
  in front of it. Fix: narrowed and shortened the patch and moved
  the front legs outward so they frame the patch as a chest.
- The hind paws were flat dark-brown ovals that read as plates.
  Fix: repainted in body fur color with toe lines.
- The ears hung very long (spaniel-like). Fix: shortened the ear
  bezier outlines by roughly 15% so they read as retriever ears.
- The eyes were large full whites, giving a startled look. Fix:
  shrank the eye whites and enlarged the pupils (kept the sideways
  cast). Also added jagged rip spikes around the sofa tears so the
  tear silhouette survives even where stuffing covers it, and
  shrank the head-top fluff tuft.

## v2 -> v3 change

v2 was close; the remaining issue was expression tone. The smaller
eyes still read googly-surprised rather than smugly innocent,
because the full white oval dominates. Fix: added a calm upper lid
(fur-colored cap over the top of each eye with an ink lid line),
which drops the "surprise" reading and sells the sideways glance
as deliberate. Also moved the head fluff tuft from the crown (where
it looked like a white cap) onto the top of the left ear, where it
reads as stuffing stuck to the dog. Verified at 200px: golden
retriever, halo, torn teal sofa and white fluff all still read
clearly, and the face (sideways eyes + raised brows + halo) carries
the joke at thumbnail size.

## Final check summary

- Output is exactly 1024x1024 PNG, RGB, about 54 KB (well under
  the 1 MiB cap), produced by `node main.ts` with no dependencies.
- Dog reads as a golden retriever: orange-gold coat, cream chest
  and muzzle, floppy darker ears, black nose, tongue out.
- Innocent expression holds: sideways-cast eyes under calm lids,
  raised brows, tilted halo as the single innocence signal.
- Burst sofa reads instantly: dark jagged tears on both sides,
  stuffing bursting out, fluff on the dog's ear/shoulder (clear of
  the face) and scattered on the floor with torn fabric scraps.
- Subject is large and centered; no empty corners (wall frames,
  rug, floorboards fill the background without competing).
