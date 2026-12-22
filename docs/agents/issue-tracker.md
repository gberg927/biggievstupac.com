# Local Markdown issues

Use one directory per feature under `.scratch/<feature>/`.
Publish specs as `spec.md` and individual tickets as `issues/NN-<slug>.md`.
Create directories as needed and number tickets from 01.
Fetch tickets by path or by number within the feature.

Put `Status:` near the top using a value from `triage-labels.md`.
Append discussion under `## Comments`.

## Wayfinding

Keep notes, decisions and open questions in `map.md`.
Put each question in its own ticket. Set `Type:` to research, prototype,
grilling or task. List dependencies as `Blocked by: NN, NN`.
Choose the lowest-numbered open, unclaimed ticket whose dependencies
are all resolved. Save `Status: claimed` before starting.
Append the answer under `## Answer`, set `Status: resolved` and add
a summary and link under `## Decisions so far` in `map.md`.
