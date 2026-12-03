# How updates reach the website

1. **Drop it in.** Put a new export or set of changes in `incoming/YYYY-MM-DD/`. Commit it.
2. **Compare.** `python tools/import_export.py incoming/YYYY-MM-DD` shows what differs from `website/`.
3. **Merge.** Apply the wanted changes to `website/` (`--apply page.html` replaces a whole page).
4. **Preview.** `cd tools && npm run build && npm run preview` and open http://localhost:5500.
   Push to the `preview` branch for an online preview.
5. **Check.** `python tools/verify_local.py` and `cd tools && npm test`
6. **Record.** `python tools/check_incoming.py --mark YYYY-MM-DD integrated` (or `rejected`).
7. **Publish.** Commit, tag, and push to `main` after the owner approves.

The pre-push hook blocks pushes to `main` while a drop is unhandled. After cloning, enable it once:

    git config core.hooksPath .githooks

Never edit files inside `incoming/` after marking them, and never put updates in an ignored folder.

## Version numbers

Tags use `vMAJOR.MINOR.PATCH`:

| Part | When to raise it | Example |
|---|---|---|
| MAJOR | A full major upgrade | `v5.0.0` -> `v6.0.0` |
| MINOR | A smaller update | `v5.0.0` -> `v5.1.0` |
| PATCH | A bug fix or very small change | `v5.1.0` -> `v5.1.1` |

Raising one part resets the parts to its right to 0. Use annotated tags: `git tag -a v5.0.1 -m "..."`.
