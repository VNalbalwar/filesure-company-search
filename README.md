# Company search

Find one of 600 made-up Indian companies by current name, former name or company number (CIN), even with a spelling mistake.

**Live:** https://company-search-filesure.vercel.app (no sign-in). The data is sample data, not official records.

## What it does

- Searches current names, former names and company numbers.
- Allows for typos, Pvt/Private, Ltd/Limited, Co/Company, Infra/Infrastructure, Agro/Agriculture, punctuation and word order.
- Shows state, incorporation date, CIN, paid-up capital and status, to tell near-identical companies apart.
- Filters by state and status. The query and filters are kept in the web address.
- Says when nothing matches, or when filters are hiding matches, and what to do next.

## Run it

Needs Node 22.12 or newer.

```bash
npm ci
npm run dev
```

Then open http://localhost:3000.

## Test it

```bash
npm test            # search and formatting, against the real companies.csv
npm run typecheck
npm run test:e2e    # Playwright and axe, needs Google Chrome installed
```

The end-to-end tests build the production app and run at 375px and 1280px wide. To run them against a deployed site instead:

```bash
BASE_URL=https://company-search-filesure.vercel.app npm run test:e2e
```

## How search ranks results

Every word typed must match a word in one name, current or former (never a mix of both). Words of up to 3 letters must be exact or the start of a word; 4–5 letters allow one mistake; longer words allow two.

Matches are then ordered by these rules, in turn:

1. Fewest spelling fixes (a half-typed word counts as half a mistake)
2. The whole name was matched
3. Current name before former name
4. Legal ending as typed (Ltd or Pvt Ltd)
5. Active companies first
6. Newest first

Company numbers are never matched loosely. A full number, the first 8 or more characters, or the last 6 digits list matches. A full number that is one character off shows no result, only a "did you mean" you have to click.

With filters and no query, companies are listed A to Z.

## Main design decisions

- **Search runs in the browser.** The CSV is read at build time and the page is static. On the development laptop a search usually takes 1–5ms; the first one, and 90 characters of junk, take up to 30ms.
- **Its own search code, no library**, so each ranking rule can be read and changed.
- **One list with aligned columns, not cards**, so two similar companies can be compared down a column.
- **The browser's own dropdowns**, which open the system picker on phones.
- **Motion with restraint.** Typing never moves rows; changing a filter slides them.

See [DESIGN.md](DESIGN.md) for colours, type, states and behaviour.

## Where things are

| File | What it does |
|---|---|
| `lib/search.ts` | Matching and ranking. No React |
| `lib/companies.ts`, `lib/format.ts` | Reads the CSV; formats money, dates and numbers |
| `components/search.tsx` | Query, filters and web address |
| `components/results.tsx` | Count, notes, list, Show more, Jump to it |
| `components/company-row.tsx` | One company |
| `components/message.tsx` | Everything shown instead of results |
| `e2e/app.e2e.ts` | End-to-end and accessibility tests |

## Known limitations

- State names typed in the search box aren't understood: `Devgiri Chemicals Tamil Nadu` finds nothing. Use the dropdown.
- "Traders" doesn't match "Trading", nor "Packagers" "Packaging". "Corp" and "Pte" aren't recognised.
- Badly misspelt words (more than two mistakes) aren't found.
- There are no company pages, so results aren't links.
- The data has no LLPs and at most one former name per company.
- On a phone, a wrong company number wraps mid-way in the "not found" message.
- If the browser blocks copying, the message squeezes the number onto two lines.
- A number picked out of a long pasted sentence isn't shown in the search box's visible part.
- No real query needs "Jump to it" beyond the first 20 results. That case was checked by temporarily setting the page size to 3.
- Not tested on a physical phone, with a screen reader, in Safari or Firefox, or with reduced motion turned on.
