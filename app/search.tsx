'use client'

import { useState } from 'react'
import type { Company } from '../lib/companies'
import { search } from '../lib/search'

// Bare version, to prove data and search work in production. DESIGN.md comes next.
export default function Search({ companies }: { companies: Company[] }) {
  const [query, setQuery] = useState('')
  const { kind, matches } = search(companies, query)

  return (
    <>
      <input
        type="search"
        aria-label="Search companies"
        placeholder="Company name, former name or number"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p>
        {kind}: {matches.length} companies
      </p>
      <ul>
        {matches.slice(0, 20).map(({ company }) => (
          <li key={company.number}>
            {company.name} ({company.number})
          </li>
        ))}
      </ul>
    </>
  )
}
