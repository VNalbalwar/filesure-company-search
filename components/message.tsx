'use client'

import * as m from 'motion/react-m'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { Search } from '@/lib/search'

const EXAMPLES = [
  ['By name', 'Kaveriya Electricals Limited'],
  ['By former name', 'Everline Foods'],
  ['By company number', 'U52469TN2007PTC116303'],
]

type Props = {
  result: Search
  query: string
  filtering: boolean
  onQuery: (query: string) => void
  onClearFilters: () => void
}

// Everything shown in place of results
export default function Message({ result, query, filtering, onQuery, onClearFilters }: Props) {
  const { kind, matches, hidden, number, suggestion, narrower } = result
  const short = query.trim().length > 60 ? `${query.trim().slice(0, 60)}…` : query.trim()

  const examples = kind === 'browse' && !filtering
  let key: string = kind
  let body: ReactNode

  if (examples) {
    body = (
      <>
        <h2 className="font-bold">Try one of these</h2>
        <ul className="mt-2 divide-y rounded-xl border bg-surface">
          {EXAMPLES.map(([label, example]) => (
            <li key={label}>
              <button
                type="button"
                className="flex min-h-11 w-full flex-wrap items-baseline justify-between gap-x-4 px-4 py-3 text-left hover:bg-muted"
                onClick={() => onQuery(example)}
              >
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="font-bold break-all text-primary">{example}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    )
  } else if (kind === 'too-short') {
    body = <p>Type at least two letters of the name.</p>
  } else if (kind === 'short-number') {
    body = <p>Type at least 8 characters of the number, or its last 6 digits.</p>
  } else if (kind === 'too-long') {
    body = <p>Paste just the company’s name or number.</p>
  } else if (matches.length === 0 && hidden > 0) {
    key = 'hidden'
    body = (
      <>
        <p>
          {hidden} {hidden === 1 ? 'match is' : 'matches are'} hidden by your filters.
        </p>
        <TextButton onClick={onClearFilters}>Clear filters</TextButton>
      </>
    )
  } else if (kind === 'none' && number) {
    body = (
      <>
        <h2 className="font-bold break-all">No company has the number {number.slice(0, 30)}.</h2>
        {suggestion ? (
          <>
            <p className="mt-2">
              One character away: {suggestion.name}{' '}
              <span className="font-mono text-sm break-all">{suggestion.number}</span>
            </p>
            <TextButton onClick={() => onQuery(suggestion.number)}>Show this company</TextButton>
          </>
        ) : (
          <p className="mt-2">Check the number, or search by name instead.</p>
        )}
      </>
    )
  } else if (kind === 'none') {
    body = (
      <>
        <h2 className="font-bold break-words">No company matches “{short}”.</h2>
        <p className="mt-2">Try fewer words, a former name, or the company number.</p>
        {narrower && (
          <TextButton onClick={() => onQuery(narrower.word)}>
            See {narrower.count} matching “{narrower.word}”
          </TextButton>
        )}
      </>
    )
  }

  // Keyed by kind: it fades in once, not again on every keystroke
  const content = body && (
    <m.div key={key} className="mt-4 md:mt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {body}
    </m.div>
  )

  // Screen readers only announce changes inside a region that is already there.
  // The examples stay outside it, so clearing the box doesn't read them all out.
  return (
    <>
      <div role="status">{!examples && content}</div>
      {examples && content}
    </>
  )
}

function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="link" className="h-11 px-0 text-base" onClick={onClick}>
      {children}
    </Button>
  )
}
