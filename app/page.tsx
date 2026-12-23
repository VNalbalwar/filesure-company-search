import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseCompanies } from '../lib/companies'
import Search from './search'

// Runs once, at build time: the page ships as static HTML with the data in it
export default function Page() {
  const companies = parseCompanies(readFileSync(join(process.cwd(), 'companies.csv'), 'utf8'))

  return (
    <main>
      <h1>Company search</h1>
      <Search companies={companies} />
    </main>
  )
}
