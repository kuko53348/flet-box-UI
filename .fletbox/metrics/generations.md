# Generations

The log of every `npm run verify` run in this app, newest last. One row per
run: when it happened, whether the gates were green, which gates failed and
which codes they reported.

A **generation** is a run of consecutive failing rows that ends at the first
green one — the rows before it are the corrections that were needed. A green
row that follows a green row is a generation that needed none.

**The north metric** is the share of generations whose *first* run was green:
the code that passed the gate with no correction at all. It is measured by
`npm run metrics`, which also prints the three failures that recurred most
often and the rule each one should belong to. That list is the loop: a code
that keeps coming back and has no rule behind it is a rule that has not been
written yet.

## Gate defects

A code listed here was reported by the gate, not by the code it checked. The
window is the first and the last day it accounts for, so the runs inside it
count as passed and never feed the rule loop: that is the framework's debt,
not a correction this app needed. `Fixed` empty (`—`) means the defect is
still open. A run after `Fixed` counts again — a defect that comes back is
this app's finding until the window is reopened. Remove a row to hand its
findings back.

| Code | Seen | Fixed | Where |
| --- | --- | --- | --- |

| When | Project | Result | Gates | Codes |
| --- | --- | --- | --- | --- |
| 2026-11-20T23:54:36.172Z | flet-box-UI | ✗ | types, lint, format | TYPE_ERROR, NO_FINAL_NL, TRAILING_WS, FORMAT_NEEDED |
| 2026-11-20T23:54:44.305Z | flet-box-UI | ✓ | — | — |
| 2026-11-20T23:54:48.649Z | flet-box-UI | ✓ | — | — |
| 2026-11-20T23:56:44.635Z | flet-box-UI | ✓ | — | — |
| 2026-11-20T23:56:48.238Z | flet-box-UI | ✓ | — | — |
| 2026-11-20T23:58:03.742Z | flet-box-UI | ✗ | ui | SMALL_TAP_TARGET |
| 2026-11-20T23:58:09.518Z | flet-box-UI | ✓ | — | — |
| 2026-11-20T23:58:13.387Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:00:36.737Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:00:39.491Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:04:37.313Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:04:40.273Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:05:10.570Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:06:03.928Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:06:37.806Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:09:30.793Z | flet-box-UI | ✗ | types, lint, format, ui | TYPE_ERROR, TRAILING_WS, NO_FINAL_NL, FORMAT_NEEDED, SMALL_TAP_TARGET |
| 2026-11-21T00:09:46.864Z | flet-box-UI | ✗ | ui | SMALL_TAP_TARGET |
| 2026-11-21T00:09:58.624Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:10:01.864Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:11:08.307Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:11:11.263Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:12:45.223Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:12:48.839Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:13:36.089Z | flet-box-UI | ✗ | types, lint, format | TYPE_ERROR, NO_FINAL_NL, FORMAT_NEEDED |
| 2026-11-21T00:13:41.374Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:13:44.633Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:16:15.118Z | flet-box-UI | ✗ | lint, format | TRAILING_WS, NO_FINAL_NL, FORMAT_NEEDED |
| 2026-11-21T00:16:18.464Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:16:21.838Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:16:39.715Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:16:43.061Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:18:26.009Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T00:18:49.063Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T00:19:17.105Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:19:32.561Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:19:37.485Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:19:41.031Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:21:40.624Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:22:07.575Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:22:13.894Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:22:23.306Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:22:34.050Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:22:38.733Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:22:42.155Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:23:28.863Z | flet-box-UI | ✗ | lint, format | NO_FINAL_NL, FORMAT_NEEDED |
| 2026-11-21T00:23:32.405Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:23:35.845Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:36:13.885Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:36:20.751Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:36:37.534Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:36:41.117Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T00:37:56.523Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:46:46.316Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:46:58.008Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:47:13.007Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T00:49:18.196Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T00:49:46.074Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T00:50:00.373Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T00:50:20.093Z | flet-box-UI | ✗ | lint, format | NO_FINAL_NL, FORMAT_NEEDED |
| 2026-11-21T00:50:23.706Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:01:01.127Z | flet-box-UI | ✗ | api, types | UNKNOWN_PROP, TYPE_ERROR |
| 2026-11-21T01:01:07.306Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:01:10.986Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:01:43.910Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:03:22.027Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T01:03:31.028Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:10:55.308Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:11:00.138Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:11:50.218Z | flet-box-UI | ✗ | types, lint, format | TYPE_ERROR, NO_FINAL_NL, FORMAT_NEEDED |
| 2026-11-21T01:12:29.063Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:12:33.591Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T01:12:45.534Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:07:16.002Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:07:26.188Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:09:00.509Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:09:07.389Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:11:49.221Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:11:54.225Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:15:07.651Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:15:12.524Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:44:27.043Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:44:34.813Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:50:56.795Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T15:51:07.513Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:51:12.423Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T15:58:55.196Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:01:10.724Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T16:01:15.543Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:01:18.733Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:01:37.872Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:01:39.187Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:02:17.947Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:02:21.326Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:02:47.883Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:02:52.216Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:03:18.537Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:03:19.848Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:05:58.625Z | flet-box-UI | ✗ | syntax, api, types | SYNTAX_ERROR, UNKNOWN_PROP, TYPE_ERROR |
| 2026-11-21T16:06:11.050Z | flet-box-UI | ✗ | syntax, api, types | SYNTAX_ERROR, UNKNOWN_PROP, TYPE_ERROR |
| 2026-11-21T16:06:28.790Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:06:34.767Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:06:53.597Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:07:18.204Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:07:33.270Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:07:46.231Z | flet-box-UI | ✗ | syntax, api, types | SYNTAX_ERROR, MISSING_EXPORT, TYPE_ERROR |
| 2026-11-21T16:08:01.368Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:08:22.829Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:08:36.102Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:08:46.680Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:09:26.818Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:09:39.285Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:10:14.539Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:10:24.567Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:10:36.410Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:10:45.981Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:10:57.082Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:11:13.116Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:12:23.665Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:12:36.850Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:12:48.418Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:13:21.307Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:13:32.174Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:13:41.880Z | flet-box-UI | ✗ | api, types | MISSING_EXPORT, TYPE_ERROR |
| 2026-11-21T16:14:02.994Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:14:26.164Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-21T16:19:14.264Z | flet-box-UI | ✗ | api, types | MISSING_EXPORT, TYPE_ERROR |
| 2026-11-21T16:19:21.248Z | flet-box-UI | ✗ | api, types | MISSING_EXPORT, TYPE_ERROR |
| 2026-11-21T16:19:28.679Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T16:19:32.195Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T16:21:09.191Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:22:09.952Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:22:19.497Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:23:09.328Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:23:29.799Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:25:56.685Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T16:26:57.333Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:27:03.178Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:27:23.295Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:30:04.404Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:30:10.194Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:42:18.571Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:42:30.662Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:47:39.204Z | flet-box-UI | ✗ | ui | UNLABELED_TOGGLE, UNLABELED_FIELD |
| 2026-11-21T16:48:18.173Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:48:23.564Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:50:47.960Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:52:19.507Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:52:25.889Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:54:51.862Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:57:06.752Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:58:47.959Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T16:59:49.011Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:01:05.545Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:17:31.377Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:19:50.594Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:21:36.699Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:23:37.254Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:24:14.227Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:24:36.603Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:25:22.478Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:27:12.251Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:32:35.897Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:33:18.101Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:34:50.295Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:35:51.239Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:36:12.976Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:45:41.139Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:46:25.945Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:47:15.054Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:54:20.955Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, LOW_CONTRAST, UNLABELED_FIELD, UNLABELED_TOGGLE |
| 2026-11-21T17:55:07.708Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-21T17:55:24.796Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:57:05.675Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:58:55.851Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T17:59:25.166Z | flet-box-UI | ✓ | — | — |
| 2026-11-21T21:35:04.736Z | flet-box-UI | ✓ | — | — |
| 2026-11-22T16:03:08.712Z | flet-box-UI | ✓ | — | — |
| 2026-11-22T16:03:31.082Z | flet-box-UI | ✓ | — | — |
| 2026-11-22T16:06:22.277Z | flet-box-UI | ✓ | — | — |
| 2026-11-22T16:17:06.880Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:13:00.210Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:15:01.504Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, OFF_SCALE_SPACING |
| 2026-11-28T22:16:08.034Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-11-28T22:16:14.609Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:17:09.505Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:22:59.837Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:23:12.776Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:23:55.011Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:27:45.380Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:32:38.581Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:35:45.244Z | flet-box-UI | ✗ | ui | SMALL_TAP_TARGET |
| 2026-11-28T22:35:54.331Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:37:02.547Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:39:53.871Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:41:39.376Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:43:03.364Z | flet-box-UI | ✗ | ui | OFF_SCALE_SPACING, OFF_SCALE_RADIUS |
| 2026-11-28T22:43:22.381Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:43:49.194Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:44:39.794Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:51:48.073Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:53:36.718Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-28T22:53:58.556Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T22:59:44.274Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-28T22:59:57.782Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:07:29.197Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-28T23:08:21.145Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:12:45.078Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:19:44.567Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:21:41.825Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:24:28.294Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:25:25.859Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:26:31.006Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:27:17.736Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:28:11.781Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:30:22.692Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:35:39.220Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-28T23:35:58.806Z | flet-box-UI | ✓ | — | — |
| 2026-11-28T23:38:35.415Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:01:43.005Z | flet-box-UI | ✗ | ui | UNLABELED_FIELD, OFF_SCALE_SPACING |
| 2026-11-29T01:02:10.122Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:06:49.876Z | flet-box-UI | ✗ | api, types | MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-11-29T01:06:59.197Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:07:52.481Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:10:24.725Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:11:28.261Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:11:49.769Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:23:02.722Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:27:51.599Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:30:12.379Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:44:04.087Z | flet-box-UI | ✗ | api | UNKNOWN_EXPORT |
| 2026-11-29T01:44:22.867Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T01:52:20.997Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:02:59.421Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, OFF_SCALE_RADIUS |
| 2026-11-29T02:03:56.275Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:07:44.482Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:10:10.439Z | flet-box-UI | ✗ | ui | OFF_SCALE_SPACING |
| 2026-11-29T02:10:20.915Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:12:04.222Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:12:23.325Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:13:45.011Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:14:36.833Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:18:10.330Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-29T02:18:20.559Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T02:21:23.652Z | flet-box-UI | ✗ | api, types | UNKNOWN_PROP, TYPE_ERROR |
| 2026-11-29T02:22:23.929Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T18:47:31.752Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T18:49:11.255Z | flet-box-UI | ✗ | lint, format | NO_FINAL_NL, FORMAT_NEEDED |
| 2026-11-29T18:49:50.337Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T18:51:59.435Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T18:52:52.097Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T18:55:28.609Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-11-29T18:55:32.725Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T18:55:49.129Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-29T21:01:55.785Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-29T21:13:25.754Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-11-29T21:15:22.136Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-29T21:15:45.766Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T21:15:58.682Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T21:30:55.805Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T21:41:39.191Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T22:22:49.120Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-11-29T22:22:58.753Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T22:45:15.703Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, SMALL_TAP_TARGET, UNLABELED_FIELD |
| 2026-11-29T22:46:18.884Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T22:59:33.176Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:03:22.019Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-29T23:03:35.050Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:07:26.519Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, OFF_SCALE_SPACING |
| 2026-11-29T23:08:02.122Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:12:12.469Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:41:21.160Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:47:02.840Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:48:12.757Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:50:00.572Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:51:05.193Z | flet-box-UI | ✓ | — | — |
| 2026-11-29T23:53:01.080Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:00:17.783Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:12:33.158Z | flet-box-UI | ✗ | api | WRONG_STACK |
| 2026-11-30T00:14:01.485Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:28:25.131Z | flet-box-UI | ✗ | api, types | MISSING_EXPORT, TYPE_ERROR |
| 2026-11-30T00:29:02.982Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:31:43.560Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:34:50.997Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:35:34.103Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:36:37.391Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:37:37.353Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-11-30T00:37:46.926Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T00:39:13.521Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T15:17:08.092Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T15:18:37.284Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T15:36:38.531Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T15:37:34.335Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T15:38:05.979Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T15:42:36.695Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_RADIUS |
| 2026-11-30T15:42:48.795Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-11-30T15:42:59.284Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:24:34.043Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:24:43.400Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:30:06.360Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:30:30.107Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:31:33.081Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:34:54.103Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:40:29.474Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:43:47.353Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, SMALL_TAP_TARGET |
| 2026-11-30T20:43:52.668Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, SMALL_TAP_TARGET |
| 2026-11-30T20:44:39.896Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T20:45:17.607Z | flet-box-UI | ✓ | — | — |
| 2026-11-30T23:26:17.674Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, RAW_COLOR, OFF_SCALE_TYPE |
| 2026-11-30T23:26:22.796Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, RAW_COLOR, OFF_SCALE_TYPE |
| 2026-11-30T23:29:01.532Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, RAW_COLOR, OFF_SCALE_TYPE |
| 2026-11-30T23:29:10.092Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, RAW_COLOR, OFF_SCALE_TYPE |
| 2026-11-30T23:33:19.190Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, RAW_COLOR, OFF_SCALE_TYPE |
| 2026-12-01T20:30:17.797Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:30:23.152Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:30:56.856Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:31:02.435Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:33:21.456Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:35:36.424Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:36:18.846Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:36:40.704Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:47:23.982Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:47:41.340Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T20:54:53.264Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T21:09:10.815Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T21:09:21.506Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-01T21:09:34.665Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-03T22:19:09.263Z | flet-box-UI | ✗ | format, api, types | FORMAT_NEEDED, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-03T22:25:45.005Z | flet-box-UI | ✗ | api, types | MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-03T22:32:43.992Z | flet-box-UI | ✗ | api, types | MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-03T22:49:45.453Z | flet-box-UI | ✗ | format, api, types | FORMAT_NEEDED, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-03T22:52:19.205Z | flet-box-UI | ✗ | format, api, types | FORMAT_NEEDED, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-03T22:55:23.130Z | flet-box-UI | ✗ | format, api, types | FORMAT_NEEDED, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-03T23:48:57.042Z | flet-box-UI | ✗ | syntax, api, types | SYNTAX_ERROR, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-04T19:31:13.027Z | flet-box-UI | ✗ | format, api, types, ui | FORMAT_NEEDED, UNKNOWN_PROP, MODULE_NOT_FOUND, TYPE_ERROR, SMALL_TAP_TARGET, LOW_CONTRAST |
| 2026-12-05T17:19:09.227Z | flet-box-UI | ✗ | lint, format, api, types | TRAILING_WS, FORMAT_NEEDED, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-05T17:19:15.053Z | flet-box-UI | ✗ | lint, format, api, types | TRAILING_WS, FORMAT_NEEDED, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-05T17:19:33.697Z | flet-box-UI | ✗ | lint, format, api, types | TRAILING_WS, FORMAT_NEEDED, MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-05T17:19:48.698Z | flet-box-UI | ✗ | api, types | MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-05T17:46:49.559Z | flet-box-UI | ✗ | api, types | MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-05T17:49:35.903Z | flet-box-UI | ✗ | api, types | MODULE_NOT_FOUND, TYPE_ERROR |
| 2026-12-05T19:53:40.505Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-05T19:54:09.860Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T20:49:13.997Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:13:45.750Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:23:19.654Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:38:08.609Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:42:29.069Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-05T21:42:38.787Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-05T21:42:47.111Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:47:31.454Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-05T21:47:39.461Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-05T21:48:14.185Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:48:26.490Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:52:51.434Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:53:42.064Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:54:18.489Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T21:59:18.628Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:13:47.508Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-05T22:14:15.140Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-05T22:14:18.665Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:18:10.983Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-12-05T22:18:20.729Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-12-05T22:18:30.417Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-12-05T22:18:44.720Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:21:08.988Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:26:18.471Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:32:28.434Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:35:54.192Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-05T22:36:03.767Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:44:23.809Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T22:58:35.406Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T23:04:34.311Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T23:09:19.770Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-05T23:09:28.017Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-05T23:09:37.620Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T23:14:16.089Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T23:26:28.347Z | flet-box-UI | ✓ | — | — |
| 2026-12-05T23:36:43.676Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T00:13:50.008Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T01:50:52.377Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T11:49:40.642Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T11:50:15.905Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T11:51:26.777Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:04:24.662Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:12:45.915Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:37:45.623Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_RADIUS, UNLABELED_FIELD |
| 2026-12-06T12:37:52.691Z | flet-box-UI | ✗ | format, types, ui | FORMAT_NEEDED, TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_RADIUS, UNLABELED_FIELD |
| 2026-12-06T12:37:59.861Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_RADIUS, UNLABELED_FIELD |
| 2026-12-06T12:38:29.742Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:46:48.172Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:51:08.989Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:51:23.344Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:52:24.297Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T12:53:14.841Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T12:53:19.748Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T12:53:24.525Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T12:53:41.956Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:14:51.649Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:14:58.536Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:15:11.789Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:17:31.999Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T13:17:37.939Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T13:19:50.946Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:21:47.830Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:22:46.515Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:26:48.372Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:38:16.009Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-12-06T13:38:32.344Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:49:57.686Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:51:11.003Z | flet-box-UI | ✗ | ui | SMALL_TAP_TARGET |
| 2026-12-06T13:51:17.192Z | flet-box-UI | ✗ | ui | SMALL_TAP_TARGET |
| 2026-12-06T13:52:24.131Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, SMALL_TAP_TARGET |
| 2026-12-06T13:53:02.660Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:53:37.289Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:54:50.584Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:56:04.874Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T13:57:58.677Z | flet-box-UI | ✗ | ui | OFF_SCALE_SPACING |
| 2026-12-06T13:58:37.610Z | flet-box-UI | ✗ | ui | OFF_SCALE_SPACING |
| 2026-12-06T13:58:54.926Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:00:18.150Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:04:33.793Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:09:52.138Z | flet-box-UI | ✗ | api, types, ui | UNKNOWN_EXPORT, TYPE_ERROR, OFF_SCALE_SPACING, UNLABELED_FIELD |
| 2026-12-06T14:13:44.688Z | flet-box-UI | ✗ | api, types, ui | UNKNOWN_EXPORT, TYPE_ERROR, OFF_SCALE_SPACING, UNLABELED_FIELD |
| 2026-12-06T14:13:56.289Z | flet-box-UI | ✗ | api, types, ui | UNKNOWN_EXPORT, TYPE_ERROR, OFF_SCALE_SPACING, UNLABELED_FIELD |
| 2026-12-06T14:17:35.288Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:26:43.384Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:27:07.383Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:27:26.761Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T14:27:39.544Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T14:27:48.833Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:28:57.993Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:29:58.127Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:36:05.226Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:36:40.152Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:39:51.388Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T14:40:18.784Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:40:54.993Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:41:57.294Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:45:30.738Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:46:24.942Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T14:51:50.243Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T15:02:10.817Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T15:09:55.639Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-12-06T15:10:12.814Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-12-06T15:10:27.049Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T15:11:36.083Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:22:20.267Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:22:38.606Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:24:35.136Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:24:40.917Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:24:45.614Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:24:50.708Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:25:27.479Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:25:32.279Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:26:07.206Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-06T16:26:12.173Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-06T16:26:28.953Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-06T16:26:33.571Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-06T16:26:56.345Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-06T16:27:01.814Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-06T16:27:29.759Z | flet-box-UI | ✗ | syntax, format, types | SYNTAX_ERROR, FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-06T16:27:54.849Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:32:59.975Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:34:41.951Z | flet-box-UI | ✗ | ui | OFF_SCALE_RADIUS, OFF_SCALE_SPACING |
| 2026-12-06T16:34:53.610Z | flet-box-UI | ✗ | ui | OFF_SCALE_RADIUS, OFF_SCALE_SPACING |
| 2026-12-06T16:35:30.163Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:36:21.754Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:37:33.468Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:38:46.946Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:40:16.699Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:41:53.131Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:43:05.757Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:43:25.910Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:46:40.736Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:46:51.328Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:47:07.774Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:50:49.326Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T16:51:56.438Z | flet-box-UI | ✗ | syntax, types | SYNTAX_ERROR, TYPE_ERROR |
| 2026-12-06T16:53:39.455Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:55:55.508Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:56:24.200Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:57:03.945Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T16:59:10.360Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:01:42.746Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:02:13.684Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:03:22.940Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:03:46.533Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:04:36.030Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:09:05.224Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:09:26.210Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:12:58.746Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:14:14.085Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:34:09.774Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:42:16.108Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:46:30.839Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T17:46:44.009Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T18:11:30.508Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T18:35:21.108Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T18:35:36.831Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T18:36:20.817Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T18:38:42.860Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T18:56:24.542Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T18:59:17.807Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T19:01:51.569Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T19:24:01.156Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T19:29:00.868Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T19:36:24.783Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T19:45:31.365Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T19:51:40.860Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T19:53:17.887Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:07:19.445Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:19:32.544Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:21:36.952Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:23:30.248Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:27:12.728Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:30:16.116Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:39:45.496Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T20:40:05.610Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:44:34.524Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:52:00.458Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:52:24.635Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:55:00.341Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T20:59:42.955Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T21:00:33.342Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T21:00:55.180Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:05:20.611Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:06:55.692Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:07:34.094Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:07:48.305Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:08:25.874Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:09:02.696Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:09:42.018Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:10:23.140Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:13:47.976Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:15:55.877Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:18:35.904Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:24:50.023Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:30:22.696Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:31:12.191Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T21:53:17.674Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T21:53:34.573Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:04:43.849Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:06:13.764Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:11:10.211Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:22:59.131Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:37:26.659Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:39:44.228Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:51:40.074Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:52:21.157Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:52:31.411Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T22:53:06.298Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:03:54.964Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:04:28.061Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:05:58.283Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:08:47.276Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:14:43.526Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:16:20.952Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:24:03.200Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:29:52.124Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:35:24.491Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-06T23:35:34.526Z | flet-box-UI | ✗ | ui | OFF_SCALE_TYPE |
| 2026-12-06T23:35:40.926Z | flet-box-UI | ✗ | ui | OFF_SCALE_TYPE |
| 2026-12-06T23:35:50.361Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:40:14.711Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-06T23:40:25.656Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:46:19.356Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:51:24.220Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:52:29.156Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:53:51.927Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:54:51.877Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:56:31.580Z | flet-box-UI | ✓ | — | — |
| 2026-12-06T23:58:57.660Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T00:05:24.729Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T00:15:15.689Z | flet-box-UI | ✗ | ui | RAW_COLOR, SMALL_TAP_TARGET |
| 2026-12-07T00:15:27.780Z | flet-box-UI | ✗ | ui | RAW_COLOR, SMALL_TAP_TARGET |
| 2026-12-07T00:15:50.401Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T00:34:44.045Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T20:53:55.357Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:19:13.862Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:27:53.293Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:32:59.398Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:40:25.042Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-07T21:40:36.797Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:40:52.777Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:45:22.784Z | flet-box-UI | ✗ | ui | OFF_SCALE_RADIUS |
| 2026-12-07T21:45:26.440Z | flet-box-UI | ✗ | ui | OFF_SCALE_RADIUS |
| 2026-12-07T21:45:48.850Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:47:05.636Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:50:39.040Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T21:56:11.584Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:00:30.830Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:05:07.412Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:08:28.899Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:09:35.383Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:10:30.551Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:14:30.722Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:16:09.870Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:20:14.759Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:23:32.196Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:27:17.948Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:30:02.027Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:31:53.454Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:32:24.923Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:37:03.482Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:42:52.328Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:45:54.594Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:47:59.757Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:48:54.526Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:52:36.682Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T22:53:54.807Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:03:39.032Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:04:23.223Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:12:23.589Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:15:04.838Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:23:39.059Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:25:50.328Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:27:10.829Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:32:02.935Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:33:00.268Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:40:10.116Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:50:54.747Z | flet-box-UI | ✓ | — | — |
| 2026-12-07T23:53:54.643Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T00:04:16.551Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-08T00:04:40.054Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T00:15:13.789Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T00:18:07.993Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T01:45:06.514Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-08T01:45:20.666Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:18:30.413Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:18:37.372Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:38:16.973Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:42:29.831Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, UNLABELED_TOGGLE, UNLABELED_FIELD, SMALL_TAP_TARGET, OFF_SCALE_SPACING, OFF_SCALE_TYPE |
| 2026-12-08T02:42:57.058Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING |
| 2026-12-08T02:43:10.818Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:44:41.842Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:54:48.574Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-08T02:54:56.439Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:55:38.437Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:57:22.486Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T02:59:28.094Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:02:48.153Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:02:48.555Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:04:24.693Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:05:25.480Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:07:49.954Z | flet-box-UI | ✗ | ui | UNLABELED_FIELD |
| 2026-12-08T03:08:00.758Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:08:33.148Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:12:51.027Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:20:55.700Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:22:00.305Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:28:08.047Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:34:40.240Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:40:33.112Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T03:45:41.318Z | flet-box-UI | ✓ | — | — |
| 2026-12-08T23:57:43.417Z | flet-box-UI | ✗ | api, types, ui | UNKNOWN_PROP, TYPE_ERROR, OFF_SCALE_TYPE |
| 2026-12-08T23:58:09.690Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:01:33.368Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:03:20.672Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:05:54.216Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:19:06.198Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:20:53.705Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:21:28.651Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:22:14.798Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:23:15.091Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:27:07.364Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:30:48.076Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:36:33.962Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-09T00:36:40.978Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T00:50:55.999Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T01:00:57.889Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T01:03:30.571Z | flet-box-UI | ✗ | ui | OFF_SCALE_SPACING |
| 2026-12-09T01:03:42.301Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T01:06:28.564Z | flet-box-UI | ✗ | format, types | FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-09T01:06:42.922Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T01:09:56.188Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T01:16:20.885Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-09T01:16:28.919Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T01:19:11.653Z | flet-box-UI | ✓ | — | — |
| 2026-12-09T01:23:27.013Z | flet-box-UI | ✗ | types, ui | TYPE_ERROR, OFF_SCALE_SPACING |
| 2026-12-09T01:23:43.292Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T19:28:58.445Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T19:33:05.157Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-10T19:33:16.271Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-10T19:33:23.668Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T19:37:18.787Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T19:44:20.416Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T19:47:55.659Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T19:50:07.195Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T19:54:06.889Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T20:07:48.250Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T20:10:40.313Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T20:15:55.639Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T20:27:19.189Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T20:37:13.991Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T20:37:57.272Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T21:21:45.843Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T21:21:54.968Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T21:30:05.505Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T21:40:24.868Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T22:06:41.558Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T22:45:18.921Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T22:45:29.764Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T23:11:31.159Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T23:55:09.877Z | flet-box-UI | ✓ | — | — |
| 2026-12-10T23:55:20.186Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T00:27:24.967Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T00:51:00.727Z | flet-box-UI | ✗ | format | FORMAT_NEEDED |
| 2026-12-11T00:51:11.609Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T00:51:19.199Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:11:39.983Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-11T01:12:06.353Z | flet-box-UI | ✗ | syntax, format, types | SYNTAX_ERROR, FORMAT_NEEDED, TYPE_ERROR |
| 2026-12-11T01:12:22.429Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:12:29.007Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:25:37.352Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:25:44.986Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:27:21.932Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:27:29.981Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:29:24.634Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:30:45.751Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:36:57.458Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-11T01:40:44.956Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:40:53.241Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:43:12.758Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:44:27.695Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:44:50.027Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:49:41.744Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:51:29.380Z | flet-box-UI | ✗ | types | TYPE_ERROR |
| 2026-12-11T01:51:41.566Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:51:49.852Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:53:20.052Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:58:53.843Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T01:59:03.093Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T02:01:30.324Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T20:24:10.997Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T20:25:02.955Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T20:55:20.146Z | flet-box-UI | ✗ | format, structure | FORMAT_NEEDED, SOURCE_OUTSIDE_ROOT |
| 2026-12-11T20:55:45.494Z | flet-box-UI | ✗ | structure | SOURCE_OUTSIDE_ROOT |
| 2026-12-11T20:57:03.009Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T21:04:22.904Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T21:06:18.279Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T21:08:30.702Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T21:10:26.956Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T21:12:19.845Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T21:13:26.069Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T21:21:01.447Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T22:02:54.905Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T22:05:08.995Z | flet-box-UI | ✓ | — | — |
| 2026-12-11T22:11:14.757Z | flet-box-UI | ✓ | — | — |
