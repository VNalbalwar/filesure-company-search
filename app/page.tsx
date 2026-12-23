import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Search from '../components/search'
import { parseCompanies } from '../lib/companies'

// Runs once, at build time: the page ships as static HTML with the data in it
export default function Page() {
  const companies = parseCompanies(readFileSync(join(process.cwd(), 'companies.csv'), 'utf8'))

  return (
    <div className="mx-auto max-w-[928px] px-4 pb-12 md:px-6">
      <header className="py-2 md:py-4">
        <span className="text-lg font-bold text-primary">FileSure</span>
      </header>
      <main>
        <h1 className="mt-1 text-2xl font-bold md:mt-8 md:text-[28px]">Find a company</h1>
        <p className="mt-1 text-sm text-muted-foreground md:text-base">Search by current name, former name or company number.</p>
        <Search companies={companies} />
      </main>
      <footer className="mt-12 text-sm text-muted-foreground">
        Sample data: {companies.length} made-up companies. Not official records.
      </footer>
    </div>
  )
}
