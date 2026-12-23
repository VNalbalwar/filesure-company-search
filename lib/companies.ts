export type Company = {
  number: string
  name: string
  oldName: string // '' if the company was never renamed
  state: string
  incorporated: string // YYYY-MM-DD
  status: string
  capital: number // paid-up capital in rupees
}

export function parseCompanies(csv: string): Company[] {
  const [, ...lines] = csv.trim().split(/\r?\n/)
  return lines.map((line) => {
    const fields = line.split(',')
    // The data has no quoted fields. Fail loudly if that ever changes.
    if (fields.length !== 7) throw new Error(`Expected 7 columns: ${line}`)
    const [number, name, oldName, state, incorporated, status, capital] = fields
    return { number, name, oldName, state, incorporated, status, capital: Number(capital) }
  })
}
