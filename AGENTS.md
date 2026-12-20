# Melcie Massage website: where everything is

One-page site for Gracie Padron's massage practice in Austin: https://www.melcie.com
Steve maintains it. GitHub Pages serves it from `main`: **pushing updates the live site within minutes.**

## Which file for which task

| Task | Open |
|---|---|
| Any change to the page: text, prices, reviews, styling | `index.html`. It is the whole site |
| Prices, policies, contact details, booking links | `_docs/facts.md` first, then `index.html` |
| Gracie's original wording: bio, FAQ, benefits, outcalls | `_docs/source-notes/`. Some of it is out of date; `facts.md` wins |
| Address of the site, search engines | `CNAME`, `robots.txt`, `sitemap.xml`. Leave these alone unless asked |

## Rules

- Files in the main folder and `uploads/` are public at melcie.com. Don't move or rename them: the page, Google and shared links use those addresses.
- Folders starting with `_` aren't published on the site, but this repo is public. Put nothing private in it, such as client names.
- `_archive/` is old designs. Don't edit it, copy from it or read it unless asked.
- A price appears in three places: the cards and the Google details in `index.html`, and `_docs/facts.md`. Change all three.
- Don't change a price, policy or health claim unless Steve or Gracie gives the new wording.
- Run `node _tools/check.mjs` after any change. It also runs before each commit, and a failure stops the commit.
- Don't push unless asked. After a push, run `node _tools/check.mjs --live`.
