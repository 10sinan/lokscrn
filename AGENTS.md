# Working on Lokscrn

## Language

Everything in this repository and on GitHub is in English: commit messages, branch and tag names,
pull requests, issues, reviews, release notes, documentation, code comments, sample texts and
pictures. The only exception is translations in `po/`.

## Checks

- `npm test` after changing `extension/lib/motion.js`
- `npm run test:session` after changing anything else in `extension/` or `tools/session/`
- `npm run pack` after adding, renaming or removing a file in `extension/` or `po/`
