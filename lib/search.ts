import type { Company } from './companies'

export type Filters = { state?: string; status?: string }

export type Match = {
  company: Company
  field: 'name' | 'oldName' | 'number'
  words: string[] // words of that name the query matched, for highlighting
  complete: boolean // every word of that name was matched
  rank: number[] // compared left to right, lower comes first
  numberPart?: [start: number, end: number] // matched part of a partial number
}

export type Search = {
  kind: 'browse' | 'results' | 'none' | 'too-short' | 'short-number' | 'too-long'
  matches: Match[]
  hidden: number // matches removed by the filters
  suggestion?: Company // a number one character away. Never counted as a match
  narrower?: { word: string; count: number } // nothing matched, but this word alone does
  number?: string // the query, when it was read as a company number
  sharedName?: { name: string; count: number } // the first result has namesakes
  // a company that used this name before is listed below current ones
  formerName?: { at: number; number: string; name: string; count: number }
}

const MAX_INPUT = 100

// ---- Names ----------------------------------------------------------------

type Legal = 'private' | 'public' | undefined

// "M/s. Devgiri (P) Ltd." -> words ['devgiri'], legal 'private'
export function parseName(text: string): { words: string[]; legal: Legal } {
  const words = text
    .toLowerCase()
    .replace(/\bm\s*\/\s*s\b/g, ' ')
    .replace(/&/g, ' and ')
    .split(/[^a-z0-9]+/)
    .filter((word) => word && word !== 'and')

  // Peel the legal ending off, so it affects ranking but never excludes anyone
  let legal: Legal
  while (words.length) {
    const last = words[words.length - 1]
    if (last === 'ltd' || editDistance(last, 'limited') <= 1) legal ??= 'public'
    else if (last === 'pvt' || (last === 'p' && legal) || editDistance(last, 'private') <= 1) legal = 'private'
    else if (!['llp', 'co', 'company'].includes(last)) break
    words.pop()
  }
  return { words, legal }
}

type Query = { words: string[]; legal: Legal; extraFixes: number }

// The last word may be a legal ending still being typed ("Devgiri Chemicals Pri").
// Then also try the query without it, at the price of any other half-typed word.
function readings(text: string): Query[] {
  const full = { ...parseName(text), extraFixes: 0 }
  const last = full.words.at(-1)
  if (full.words.length < 2) return [full]
  const halfEnding =
    ['private', 'limited', 'pvt', 'ltd'].some((w) => w.startsWith(last!)) ||
    // A lone "c" after one word is more likely the start of "chemicals"
    ('company'.startsWith(last!) && (last!.length > 1 || full.words.length > 2))
  if (!halfEnding) return [full]
  return [full, { ...parseName(full.words.slice(0, -1).join(' ')), extraFixes: 0.5 }]
}

// Letters added, dropped, changed or swapped with a neighbour (each counts 1)
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + change)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[a.length][b.length]
}

// The data writes these two short. People often write them out in full.
const LONG_FORMS: Record<string, string> = { infra: 'infrastructure', agro: 'agriculture' }

// Names reuse a few dozen words, so remember each comparison
const costs = new Map<string, number | undefined>()

function wordCost(typed: string, word: string): number | undefined {
  const key = `${typed} ${word}`
  if (!costs.has(key)) {
    const long = LONG_FORMS[word]
    const short = compareWords(typed, word)
    const full = long ? compareWords(typed, long) : undefined
    costs.set(key, full === undefined || (short !== undefined && short < full) ? short : full)
  }
  return costs.get(key)
}

// 0 = exact, 0.5 = half typed, 1 or 2 = spelling mistakes, undefined = no match
function compareWords(typed: string, word: string): number | undefined {
  if (typed === word) return 0
  if (typed.length >= 2 && word.startsWith(typed)) return 0.5
  const allowed = typed.length <= 3 ? 0 : typed.length <= 5 ? 1 : 2
  if (Math.abs(typed.length - word.length) > allowed) return undefined
  const distance = editDistance(typed, word)
  return distance <= allowed ? distance : undefined
}

type Alignment = { fixes: number; used: number[] }

// Try every way of pairing the typed words with different words of one name,
// and keep the cheapest. Every typed word must find a partner.
// "blue peak" can pair with "bluepeak", and "bluepeakinfra" with two words.
function align(typed: string[], words: string[], used: number[] = []): Alignment | undefined {
  if (typed.length === 0) return { fixes: 0, used }
  // Each name word can take at most two typed words, so give up early
  if (typed.length > 2 * (words.length - used.length)) return undefined
  let best: Alignment | undefined

  const tryPair = (text: string, rest: string[], taken: number[], maxCost: number) => {
    const word = taken.map((i) => words[i]).join('')
    // One letter is enough for the last word, after another has already matched
    const justStarted = rest.length === 0 && used.length > 0 && text.length === 1 && word.startsWith(text)
    const cost = justStarted ? 0.5 : wordCost(text, word)
    if (cost === undefined || cost > maxCost) return
    const tail = align(rest, words, [...used, ...taken])
    if (!tail) return
    const fixes = cost + tail.fixes
    if (!best || fixes < best.fixes || (fixes === best.fixes && tail.used.length > best.used.length)) {
      best = { fixes, used: tail.used }
    }
  }

  for (let i = 0; i < words.length; i++) {
    if (used.includes(i)) continue
    tryPair(typed[0], typed.slice(1), [i], 2)
    // Joined words must be exact or half typed, so junk words are not swallowed
    if (typed.length > 1) tryPair(typed[0] + typed[1], typed.slice(2), [i], 0.5)
    if (i + 1 < words.length && !used.includes(i + 1)) tryPair(typed[0], typed.slice(1), [i, i + 1], 0.5)
  }
  return best
}

// ---- Ranking --------------------------------------------------------------

// Company names never change, so split each one into words only once
const parsedNames = new Map<string, ReturnType<typeof parseName>>()

function parsedName(text: string) {
  let name = parsedNames.get(text)
  if (!name) parsedNames.set(text, (name = parseName(text)))
  return name
}

function matchName(company: Company, field: 'name' | 'oldName', query: Query): Match | undefined {
  const name = parsedName(company[field])
  const found = align(query.words, name.words)
  if (!found) return undefined
  const complete = found.used.length === name.words.length
  const rank = [
    found.fixes + query.extraFixes, // 1. fewest spelling fixes
    complete ? 0 : 1, // 2. whole name matched
    field === 'oldName' ? 1 : 0, // 3. current name before former
    query.legal && query.legal !== name.legal ? 1 : 0, // 4. legal ending as typed
    company.status === 'Active' ? 0 : 1, // 5. Active first
    -Number(company.incorporated.replaceAll('-', '')), // 6. newest first
  ]
  return { company, field, words: found.used.map((i) => name.words[i]), complete, rank }
}

function byRank(a: Match, b: Match): number {
  const i = a.rank.findIndex((value, index) => value !== b.rank[index])
  return i === -1 ? a.company.number.localeCompare(b.company.number) : a.rank[i] - b.rank[i]
}

// Each company appears once, under whichever of its two names matches better.
// The two names are never mixed.
function matchNames(companies: Company[], queries: Query[]): Match[] {
  const matches: Match[] = []
  for (const company of companies) {
    const tries = queries.flatMap((query) => [matchName(company, 'name', query), matchName(company, 'oldName', query)])
    const best = tries.filter((match) => match !== undefined).sort(byRank)[0]
    if (best) matches.push(best)
  }
  return matches.sort(byRank)
}

// ---- Company numbers ------------------------------------------------------

// 21 characters in the shape of a number, found even inside other text.
// Spaces, dots and hyphens are allowed between characters.
const FULL_NUMBER =
  /(?<![a-z0-9])[lu](?:[\s.-]*\d){5}(?:[\s.-]*[a-z]){2}(?:[\s.-]*\d){4}(?:[\s.-]*[a-z]){3}(?:[\s.-]*\d){6}(?![a-z0-9])/i

const compact = (text: string) => text.replace(/[^a-z0-9]/gi, '').toUpperCase()

// The query as a company number, or undefined if it reads like a name
function asNumber(query: string): string | undefined {
  const full = query.match(FULL_NUMBER)
  if (full) return compact(full[0])
  const text = compact(query).replace(/^CIN/, '')
  return /^([LU]\d[A-Z0-9]*|\d{4,})$/.test(text) ? text : undefined
}

// Numbers are never fuzzy: a wrong company is worse than none
function matchNumber(companies: Company[], number: string): Match[] {
  const test =
    number.length === 21 ? (n: string) => n === number
    : /^\d{6}$/.test(number) ? (n: string) => n.endsWith(number)
    : /^[LU]/.test(number) && number.length >= 8 && number.length < 21 ? (n: string) => n.startsWith(number)
    : () => false
  const part: Match['numberPart'] =
    number.length === 21 ? undefined
    : /^\d{6}$/.test(number) ? [15, 21]
    : [0, number.length]
  return companies
    .filter((company) => test(company.number))
    .map((company) => ({ company, field: 'number', words: [], complete: true, rank: [], numberPart: part }))
}

// ---- What the first screen of results could hide ---------------------------

function notes(matches: Match[]): Pick<Search, 'sharedName' | 'formerName'> {
  const first = matches[0]
  const namesakes =
    first?.field === 'name' && first.complete
      ? matches.filter((m) => m.company.name === first.company.name).length
      : 0
  const firstCurrent = matches.findIndex((m) => m.field === 'name')
  const renamed = matches.filter(
    (m, i) => m.field === 'oldName' && m.complete && firstCurrent !== -1 && i > firstCurrent,
  )
  return {
    sharedName: namesakes > 1 ? { name: first.company.name, count: namesakes } : undefined,
    formerName: renamed.length
      ? {
          at: matches.indexOf(renamed[0]),
          number: renamed[0].company.number,
          name: renamed[0].company.name,
          count: renamed.length,
        }
      : undefined,
  }
}

// Splits a name into plain and matched pieces, for marking on screen
export function highlight(name: string, words: string[]): { text: string; marked: boolean }[] {
  const parts: { text: string; marked: boolean }[] = []
  for (const text of name.split(/([a-z0-9]+)/i).filter(Boolean)) {
    const marked = words.includes(text.toLowerCase())
    const gap = parts.at(-1)
    const before = parts.at(-2)
    // one mark across "Devgiri Chemicals", not two
    if (marked && before?.marked && gap?.text === ' ') {
      parts.pop()
      before.text += ' ' + text
    } else parts.push({ text, marked })
  }
  return parts
}

// ---- Search ---------------------------------------------------------------

export function search(companies: Company[], query: string, filters: Filters = {}): Search {
  const keep = ({ company }: Match) =>
    (!filters.state || company.state === filters.state) &&
    (!filters.status || company.status === filters.status)

  // Filtering and notes happen here, on the list that is returned. A sort added
  // here, before notes(), keeps "Jump to it" pointing at the right row.
  const answer = (all: Match[], extra: Partial<Search> = {}): Search => {
    const matches = all.filter(keep)
    const kind = matches.length ? 'results' : 'none'
    return { kind, matches, hidden: all.length - matches.length, ...notes(matches), ...extra }
  }
  const nothing = (kind: Search['kind']): Search => ({ kind, matches: [], hidden: 0 })

  const text = query.trim()

  if (!text) {
    // Filters only: A to Z, then newest, so shared names sit together
    const all = [...companies]
      .sort((a, b) => a.name.localeCompare(b.name, 'en') || b.incorporated.localeCompare(a.incorporated))
      .map((company): Match => ({ company, field: 'name', words: [], complete: false, rank: [] }))
    return answer(all, { kind: 'browse' })
  }

  const number = asNumber(text)
  if (number) {
    const found = matchNumber(companies, number)
    if (found.length) return answer(found, { number })
    const tooShort = /^\d{1,5}$/.test(number) || (/^[LU]/.test(number) && number.length < 8)
    if (tooShort) return nothing('short-number')
    const near =
      number.length >= 20 && number.length <= 22
        ? companies.filter((company) => editDistance(number, company.number) === 1)
        : []
    return answer([], { number, suggestion: near.length === 1 ? near[0] : undefined })
  }

  if (text.length > MAX_INPUT) return nothing('too-long')

  const queries = readings(text)
  const { words, legal } = queries[0]
  if (words.join('').length < 2) return nothing('too-short')

  const all = matchNames(companies, queries)
  if (all.length || words.length < 2) return answer(all)

  const best = words
    .map((word) => ({ word, count: matchNames(companies, [{ words: [word], legal, extraFixes: 0 }]).filter(keep).length }))
    .filter((option) => option.count > 0)
    .sort((a, b) => a.count - b.count)[0]
  if (!best) return answer(all)

  // Show the word the way it was typed
  const typed = text.split(/[^a-z0-9]+/i).find((word) => word.toLowerCase() === best.word)
  return answer(all, { narrower: { word: typed ?? best.word, count: best.count } })
}
