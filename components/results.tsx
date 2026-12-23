'use client'

import { AnimatePresence, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { flushSync } from 'react-dom'
import type { Search } from '@/lib/search'
import CompanyRow, { COLUMNS } from './company-row'
import type { Cause } from './search'

export const PAGE = 20

type Props = {
  result: Search
  visible: boolean
  shown: number
  cause: Cause
  onShow: (shown: number) => void
  filtering: boolean
  onClearFilters: () => void
}

export default function Results({ result, visible, shown, cause, onShow, filtering, onClearFilters }: Props) {
  const { matches, hidden, sharedName, formerName } = result
  const rows = visible ? matches.slice(0, shown) : []
  const reducedMotion = useReducedMotion()

  // flushSync puts the new rows on screen at once, so they can be scrolled to
  const jump = () => {
    if (!formerName) return
    flushSync(() => onShow(Math.max(shown, Math.ceil((formerName.at + 1) / PAGE) * PAGE)))
    const row = document.getElementById(formerName.number)!
    row.dataset.jumped = '' // tints it while it has focus (see the row's classes)
    row.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })
    row.focus({ preventScroll: true })
  }

  // The button may disappear, so focus moves to the first of the new rows
  const showMore = () => {
    const firstNew = matches[shown].company.number
    flushSync(() => onShow(shown + PAGE))
    document.getElementById(firstNew)?.focus({ preventScroll: true })
  }

  const count =
    result.kind === 'browse'
      ? `${matches.length} ${matches.length === 1 ? 'company' : 'companies'}, A to Z`
      : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`

  // With filters only, everything else is "hidden", which is not worth saying
  const hiddenNote = result.kind === 'results' && hidden > 0 ? `, ${hidden} hidden by filters.` : ''

  return (
    <>
      <div className="mt-3 space-y-1 text-sm md:mt-6">
        <div className="flex flex-wrap items-center gap-x-2">
          <p role="status" className="text-muted-foreground">
            {rows.length > 0 && count + hiddenNote}
          </p>
          {filtering && rows.length > 0 && (
            <button type="button" className="link-button -my-3 h-11" onClick={onClearFilters}>
              Clear filters
            </button>
          )}
        </div>
        {sharedName && (
          <p>
            {sharedName.count} companies share the name “{sharedName.name}”. Compare state, date and number.
          </p>
        )}
        {formerName && (
          <div>
            <p>
              {formerName.count === 1
                ? `Also the former name of ${formerName.name}.`
                : `${formerName.count} other companies used to have this name.`}
            </p>
            {/* 44px to tap, but takes only 28px of height */}
            <button type="button" className="link-button -my-2 h-11" onClick={jump}>
              Jump to {formerName.count === 1 ? 'it' : 'them'}
            </button>
          </div>
        )}
      </div>

      <div className={rows.length ? 'mt-2 overflow-hidden rounded-xl border bg-surface' : ''}>
        {rows.length > 0 && (
          <div aria-hidden className={`hidden border-b px-4 py-2 text-sm text-muted-foreground ${COLUMNS}`}>
            <span>Company</span>
            <span>Registered</span>
            <span>Paid-up capital</span>
            <span>Status</span>
          </div>
        )}
        {/* Always mounted, so rows that appear later can fade in */}
        <ul className="relative">
          <AnimatePresence mode="popLayout" initial={false} custom={cause}>
            {rows.map((match) => (
              <m.li
                key={match.company.number}
                id={match.company.number}
                tabIndex={-1}
                layout="position"
                custom={cause}
                variants={{
                  hidden: { opacity: 0, y: 4 },
                  shown: { opacity: 1, y: 0 },
                  // Only a filter change fades rows out. Typing removes them at once.
                  gone: (why: Cause) => ({ opacity: 0, transition: { duration: why === 'filter' ? 0.15 : 0 } }),
                }}
                initial={cause === 'load' ? false : 'hidden'}
                animate="shown"
                exit="gone"
                // Rows slide into place only after a filter change
                transition={{ layout: { duration: cause === 'filter' ? 0.18 : 0 } }}
                className="border-b bg-surface last:border-b-0 focus-visible:-outline-offset-2 data-jumped:focus:bg-mark data-jumped:focus:[&_mark]:bg-surface"
              >
                <CompanyRow match={match} />
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>

      {visible && matches.length > shown && (
        <div className="mt-4 text-center">
          <button
            type="button"
            className="h-11 rounded-lg border border-input bg-surface px-6 font-medium hover:bg-muted active:translate-y-px"
            onClick={showMore}
          >
            Show more
          </button>
        </div>
      )}
    </>
  )
}
