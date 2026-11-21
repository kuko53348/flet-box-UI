# Memory: editor control layout traps

**What (fact):** `Input` and `Dropdown` render their label *inside* the widget
box. Passing `height: 40` squeezes label + field into 40px (measured
`scrollHeight: 65`, `clientHeight: 40`) and Dropdown adds `overflow: auto`, so
labels and fields overlap. Remove `height`; the native field already has
`min-height: 40px` for the tap target. An outlined `Input` field is
`box-sizing: content-box` with a 1px border, so a `width: 120` control measures
122px; `variant: 'filled'` removes the border and fits exactly. `boxSizing` on
the widget reaches the outer wrapper, not the internal field.

**Why (reason):** the user reported many visual errors after the editor redesign;
DOM measurement found every one of 28 fields clipped vertically and 2px over
horizontally. Composite editors were `Column({ width: '100%' })`, so they
stretched to full card width while scalars stayed 120px and left 240px holes
under `justifyContent: 'space-between'`.

**How to apply:** keep editor controls at their natural height, use
`variant: 'filled'`, give BoxEditor a fixed 328px width (`maxWidth: '100%'`) and
SliderEditor 120px, and lay props out in pairs of `flex: 1` cells capped at
160px; boxes get their own row. Verify with a DOM check of
`scrollHeight > clientHeight` and `scrollWidth > clientWidth`, not only `npm run ui`.

**Dates:** 2026-11-21 · fixed, verify green (9 gates), no clipped fields or overflow.
