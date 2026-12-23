'use client'

import { AnimatePresence, useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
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
}

export default function Results({ result, visible, shown, cause, onShow }: Props) {
  const { matches, sharedName, formerName } = result
  const rows = visible ? matches.slice(0, shown) : []
  const [jumpedTo, setJumpedTo] = useState('')
  const reducedMotion = useReducedMotion()

  // Runs after the rows needed for the jump are on screen
  useEffect(() => {
    if (!jumpedTo) return
    const row = document.getElementById(jumpedTo)
    row?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })
    row?.focus({ preventScroll: true })
    const timer = setTimeout(() => setJumpedTo(''), 2000)
    return () => clearTimeout(timer)
  }, [jumpedTo, reducedMotion])

  const jump = () => {
    if (!formerName) return
    onShow(Math.max(shown, Math.ceil((formerName.at + 1) / PAGE) * PAGE))
    setJumpedTo(formerName.number)
  }

  const count =
    result.kind === 'browse'
      ? `${matches.length} ${matches.length === 1 ? 'company' : 'companies'}, A to Z`
      : `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`

  return (
    <>
      <div className="mt-6 space-y-1 text-sm">
        <p role="status" className="text-muted-foreground">
          {rows.length > 0 && count}
        </p>
        {sharedName && (
          <p>
            {sharedName.count} companies share the name “{sharedName.name}”. Compare state, date and number.
          </p>
        )}
        {formerName && (
          <p>
            {formerName.count === 1
              ? `Also the former name of ${formerName.name}.`
              : `${formerName.count} other companies used to have this name.`}{' '}
            <Button variant="link" className="h-11 px-1" onClick={jump}>
              Jump to {formerName.count === 1 ? 'it' : 'them'}
            </Button>
          </p>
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
                className={`border-b last:border-b-0 ${jumpedTo === match.company.number ? 'bg-mark' : 'bg-surface'}`}
              >
                <CompanyRow match={match} />
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>

      {visible && matches.length > shown && (
        <div className="mt-4 text-center">
          <Button variant="outline" className="h-11 border-input px-6 text-base" onClick={() => onShow(shown + PAGE)}>
            Show more
          </Button>
        </div>
      )}
    </>
  )
}
