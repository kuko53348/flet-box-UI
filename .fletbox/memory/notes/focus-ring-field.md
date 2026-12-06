# Field focus ring hugs inside the border

- **What:** the composite-field ring (`[data-fb-field]` in framework `src/utils/focusRing.js`) is an inset `box-shadow: inset 0 0 0 2px var(--color-focusRing)`, not an offset outline. The generic offset ring stays for standalone controls.
- **Why:** an outline at `outline-offset: 2px` floats outside the wrapper's visible border; inside tight `overflow` ancestors only its diagonal corners survive clipping, showing as ticks protruding from the input (seen on the /projects search).
- **How to apply:** never reintroduce an offset outline on `[data-fb-field]`; the a11y suite (framework `tests/a11y.test.js` §12) asserts the inset sentinel ring. Repro: focus any `Input` with keyboard and compare border box vs ring.
