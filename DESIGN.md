# Company search: design

**Who and why.** CAs, lawyers and business owners, on their first visit, finding one company among near-twins. It is a tool, not a landing page: the search box is the first thing on screen.

**One idea.** The page reads like a register you can compare down: one ruled list with aligned columns, so the differences between two similar companies line up. No card grid, no hero, no gradients.

## Colour (light only)

| Token | Value | Use |
|---|---|---|
| `ground` | `#F6F5F9` | page |
| `surface` | `#FFFFFF` | search box, results list |
| `ink` | `#1E1B2E` | names, body |
| `muted` | `#5A576E` | secondary text |
| `line` | `#E3E0EA` | rules between rows |
| `control-line` | `#8B879E` | input and select borders |
| `accent` | `#A860B9` | FileSure purple: focus ring |
| `accent-strong` | `#85399A` | wordmark, buttons, links (FileSure purple is too light for small text) |
| `mark` | `#F0E2F4` | behind matched words |

Status badges always carry the word, so colour is never the only signal.

| Status | Text on background |
|---|---|
| Active | `#17663A` on `#E5F4EA` |
| Under Liquidation | `#AE1C14` on `#FDECEA` |
| Amalgamated | `#7A4A00` on `#FCF0D6` |
| Strike Off | `#47445A` on `#E9E7EF` |

Text on `ground`, `surface` and the status badges measures at least 6:1. On `mark`, `ink` is 13.5:1, while `muted` and `accent-strong` are about 5.5:1. All pass the 4.5:1 minimum. `control-line` is 3.5:1.

## Type

- **Atkinson Hyperlegible Next** for everything. It was drawn to keep similar characters apart (0/O, 1/I/l), which matters when comparing near-identical names.
- **Atkinson Hyperlegible Mono** for company numbers only, so they line up row to row.
- Both load through `next/font` (self-hosted). Tabular figures for dates and money.

| Size | Weight | Use |
|---|---|---|
| 28px (24 on phone) | 700 | page title |
| 18px | 700 | company name |
| 16px | 400 | body, inputs (16px stops iOS zooming) |
| 14px | 400 | secondary lines, numbers, column headings |
| 13px | 700 | status badge |

## Space and shape

- 4px grid: 4, 8, 12, 16, 24, 32, 48.
- One column, 880px at most, left aligned. Side padding 16px (phone), 24px (desktop).
- Radius: controls 10px, results list 12px, badges fully round. No shadows.
- On phones the space above the results is kept tight, so they show above the keyboard. Nothing moves when someone starts typing.
- Anything tappable is at least 44px high.

## Signature: the company number

`CIN U52469TN2007PTC116303`: labelled "CIN", in mono, all in `muted`. No part is emphasised: a bold state and year read like a search match. No spaces are added inside the number, so selecting or copying gives it exactly. A partial number search marks the matched part.

## Layout

Desktop (768px and up):

```
FileSure

Find a company
Search by current name, former name or company number.

[ search   Devgiri Chemicals                                          x ]
[ All states v ]   [ All statuses v ]

6 matches. 5 share the name "Devgiri Chemicals Private Limited":
compare state, date and number.
Also the former name of Lotusfield Chemicals (India) Limited. Jump to it

+-----------------------------------------------------------------------+
| Company                          Registered      Paid-up      Status  |
|-----------------------------------------------------------------------|
| Devgiri Chemicals Private Ltd.   Tamil Nadu      ₹3.51 crore  Active  |
| CIN U82121TN2018PTC174117 [copy] 25 Jan 2018                          |
|                                  (8 years)                            |
|-----------------------------------------------------------------------|
| Devgiri Chemicals Private Ltd.   Tamil Nadu      ₹2.40 crore  Active  |
| Formerly Udayan Chemicals Pvt Ltd  28 Jul 2007                        |
| CIN U52469TN2007PTC116303 [copy] (19 years)                           |
+-----------------------------------------------------------------------+
                          [ Show more ]
Sample data: 600 made-up companies. Not official records.
```

(Names are never shortened in the real page; "Ltd." above only fits the drawing.)

Phone (under 768px): same order, stacked, no column headings.

```
FileSure
Find a company
[ search  Devgiri Chem..   x ]
[ All states v ][ All statuses v ]
6 matches
+----------------------------+
| Devgiri Chemicals Private  |
| Limited                    |
| (Active)                   |
| Tamil Nadu                 |
| 25 Jan 2018 (8 years)      |
| CIN U82121TN2018PTC174117 [copy]
| Paid-up ₹3.51 crore        |
|----------------------------|
```

## States

| State | What shows |
|---|---|
| Loading | Box disabled, "Loading companies" |
| First visit | Three examples that fill the box when clicked: by name, by former name, by number |
| Filters, no query | The filtered list |
| Results | Count, then notes (shared name, former name), then the list, 20 at a time |
| Matched a former name | "Formerly ..." marked and labelled "Matched former name" |
| No match | "No company matches '...'". Try fewer words, a former name, or the company number. If one word matches: "See 29 matching 'Devgiri'", with the word as typed |
| Number not found | "No company has the number ..." and, if one is a character away, its name with "Show this company" |
| All hidden by filters | "3 matches are hidden by your filters." with "Clear filters" |
| Some hidden by filters | Count line: "2 matches, 30 hidden by filters." with "Clear filters" |
| Too little | "Type at least two letters of the name." |
| Part of a number | "Type at least 8 characters of the number, or its last 6 digits." |
| Too long (over 100 characters, no number inside) | "Paste just the company's name or number." |

Rows are not links (there is no detail page), so they have no hover effect.

| Control | States |
|---|---|
| Search box | rest, hover (darker border), focus (2px `accent` ring), filled (clear button; Esc also clears), disabled |
| Select | rest, hover, focus, filtering (`accent-strong` border) |
| Copy | rest, hover, focus, copied (tick and "Copied", 1.5s), failed ("Select the number to copy it", 3s) |
| Text buttons | rest, hover (underline), focus, pressed |

Result counts, copy results and the messages that replace results are announced to screen readers.

When a button removes itself, focus moves on instead of jumping to the top: "Clear filters" to the state dropdown (the search box would open a phone's keyboard), "Show more" to the first new row.

Paid-up capital: crore always with two decimals (₹2.40 crore), lakh as it comes (₹15 lakh).

## Order

| When | Order |
|---|---|
| A query | By match: fewest spelling fixes, whole name matched, current before former, legal ending, Active, newest |
| Filters only, empty query | Name A to Z, then newest. Companies sharing a name sit together. The count line says "A to Z" |

## The former-name note and "Jump to it"

The note shows when a company matched by its former name (every word of that name) sits below a current-name result. "Jump to it" loads as many rows as needed to include that row (in steps of 20), scrolls to it, moves keyboard focus to it and tints it while it has focus. Clicking a row does not tint it, since rows are not links. With reduced motion it jumps without smooth scrolling.

## Web address

`?q=devgiri&state=Tamil+Nadu&status=Active`

- A refresh or a shared link restores the query and both filters.
- The address is replaced, never added to, so typing and filtering create no history entries. Back leaves the page.
- It is written shortly after typing pauses, because some browsers block very frequent updates.
- A state or status that doesn't exist is ignored.

## Motion

Only when the set of companies on screen changes, or after a click. 120 to 200ms, ease-out. No page-load animation.

| Moment | Motion |
|---|---|
| Typing | New rows fade in. Rows already there do not move or replay. Removed rows vanish at once. |
| Changing a filter, clearing filters | Removed rows fade out, the rest slide up into place |
| Show more | New rows fade in |
| No-match and other messages | Fade in once, not again while you keep typing |
| Copy | Tick scales in |

Reduced motion (`MotionConfig reducedMotion="user"`): no sliding or scaling, only short fades. Motion's features load after first paint, so animation never delays typing.

## Components

- From shadcn/ui: `native-select` only. Buttons are plain `<button>` elements.
- Written here: search box (a plain input with an icon and a clear button), result row, status badge, messages.
- Selects are the browser's own. On a phone that opens the system picker: large targets, never clipped, works with keyboard and screen readers, and needs no extra code.
