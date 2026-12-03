# Whistleblower Lab website

- `website/` is the only published folder. New updates arrive in `incoming/` (see `docs/WORKFLOW.md`).
- Before reporting status or saying there are no pending changes: run `python tools/check_incoming.py`,
  `git status --short --ignored`, and look in `incoming/` regardless of file dates.
- Never push to `main` (it deploys live) without the owner's go-ahead. Tag each finished round as `vMAJOR.MINOR.PATCH` (docs/WORKFLOW.md).
- `website/support.js` is generated; do not edit it.
