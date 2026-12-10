# Proofreading sets

Four Word files, one per language, for native speakers to check every text of the game: the store pages, the privacy
page and the game itself (1172 lines in version 171). A line has the same number in all four files, and
`docs/proofreading-v171/rows.json` tells for each number the file and line of the source it comes from, so the
corrections can be put back.

```sh
npm install --no-save --no-package-lock --prefix /tmp/proof acorn@8 acorn-walk@8
node scripts/proofreading/scan.mjs        # every [en, ru, he, fr] text in src/ → /tmp/proof/strings.json
node scripts/proofreading/assemble.mjs    # + store pages and privacy page, numbered → /tmp/proof/rows.json
NODE_PATH=$(npm root -g) node scripts/proofreading/make-docs.js docs/proofreading-v171
```

The scripts read and write under /tmp/proof; adjust the paths at their top if needed.
