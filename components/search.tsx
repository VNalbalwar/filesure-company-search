'use client'

import { SearchIcon, XIcon } from 'lucide-react'
import { LazyMotion, MotionConfig } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import type { Company } from '@/lib/companies'
import { search } from '@/lib/search'
import Message from './message'
import Results, { PAGE } from './results'

// Why the screen is changing. It decides what animates.
export type Cause = 'load' | 'type' | 'filter' | 'more'

type View = { query: string; state: string; status: string; shown: number; cause: Cause }

const loadFeatures = () => import('./motion-features').then((module) => module.default)

export default function Search({ companies }: { companies: Company[] }) {
  const [ready, setReady] = useState(false) // true once the web address has been read
  const [view, setView] = useState<View>({ query: '', state: '', status: '', shown: PAGE, cause: 'load' })
  const input = useRef<HTMLInputElement>(null)
  const stateSelect = useRef<HTMLSelectElement>(null)

  const states = useMemo(() => [...new Set(companies.map((c) => c.state))].sort(), [companies])
  const statuses = useMemo(() => [...new Set(companies.map((c) => c.status))].sort(), [companies])

  const { query, state, status } = view
  const result = useMemo(() => search(companies, query, { state, status }), [companies, query, state, status])
  const filtering = !!(state || status)

  // Any change of query or filters goes back to the first page
  const change = (next: Partial<View>, cause: Cause) => setView((now) => ({ ...now, shown: PAGE, ...next, cause }))
  const setQuery = (query: string) => {
    change({ query }, 'type')
    input.current?.focus()
  }

  // The "Clear filters" button disappears, so focus moves to the dropdowns it reset.
  // Not to the search box: that would open the keyboard on a phone.
  const clearFilters = () => {
    change({ state: '', status: '' }, 'filter')
    stateSelect.current?.focus()
  }

  // Restore from a refreshed or shared link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const known = (key: string, options: string[]) => {
      const value = params.get(key) ?? ''
      return options.includes(value) ? value : ''
    }
    setView((now) => ({
      ...now,
      query: params.get('q') ?? '',
      state: known('state', states),
      status: known('status', statuses),
    }))
    setReady(true)
  }, [states, statuses])

  // Keep the address in step, without adding history entries. Waits for a pause
  // in typing, because some browsers block very frequent updates.
  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => {
      const entries = Object.entries({ q: query, state, status }).filter(([, value]) => value)
      const params = new URLSearchParams(entries)
      window.history.replaceState(null, '', params.size ? `?${params}` : window.location.pathname)
    }, 300)
    return () => clearTimeout(timer)
  }, [ready, query, state, status])

  const filters = [
    { key: 'state', label: 'State', all: 'All states', value: state, options: states },
    { key: 'status', label: 'Status', all: 'All statuses', value: status, options: statuses },
  ]

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
        <form role="search" className="relative mt-4 md:mt-6" onSubmit={(event) => event.preventDefault()}>
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <input
            ref={input}
            type="search"
            aria-label="Search companies"
            placeholder={ready ? 'Company name or number' : 'Loading companies'}
            disabled={!ready}
            value={query}
            onChange={(event) => change({ query: event.target.value }, 'type')}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setQuery('')
            }}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
            className="h-14 w-full rounded-lg border border-input bg-surface pr-14 pl-12 text-base outline-none hover:border-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              className="absolute top-1/2 right-1.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
              onClick={() => setQuery('')}
            >
              <XIcon aria-hidden className="size-5" />
            </button>
          )}
        </form>

        <div className="mt-2 flex gap-2 md:mt-3">
          {filters.map((filter) => (
            <NativeSelect
              key={filter.key}
              ref={filter.key === 'state' ? stateSelect : undefined}
              aria-label={filter.label}
              disabled={!ready}
              value={filter.value}
              onChange={(event) => change({ [filter.key]: event.target.value }, 'filter')}
              className={`flex-1 sm:w-52 sm:flex-none ${filter.value ? '[&>select]:border-primary' : ''}`}
            >
              <NativeSelectOption value="">{filter.all}</NativeSelectOption>
              {filter.options.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {option}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          ))}
        </div>

        {ready && (
          <>
            <Message
              result={result}
              query={query}
              filtering={filtering}
              onQuery={setQuery}
              onClearFilters={clearFilters}
            />
            <Results
              result={result}
              // With nothing typed and no filter, the examples show instead of a list
              visible={result.kind !== 'browse' || filtering}
              shown={view.shown}
              cause={view.cause}
              onShow={(shown) => setView((now) => ({ ...now, shown, cause: 'more' }))}
              filtering={filtering}
              onClearFilters={clearFilters}
            />
          </>
        )}
      </MotionConfig>
    </LazyMotion>
  )
}
