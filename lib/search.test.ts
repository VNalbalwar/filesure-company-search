import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { parseCompanies } from './companies'
import { highlight, parseName, search, type Filters } from './search'

const companies = parseCompanies(readFileSync(new URL('../companies.csv', import.meta.url), 'utf8'))
const run = (query: string, filters?: Filters) => search(companies, query, filters)
const numbers = (query: string, filters?: Filters) => run(query, filters).matches.map((m) => m.company.number)

test('reads all 600 rows', () => {
  expect(companies).toHaveLength(600)
  expect(companies.filter((c) => c.oldName)).toHaveLength(90)
})

describe('the 15 planned queries', () => {
  test.each([
    [1, 'kaveriya electricals ltd', 'U52577TN2024PLC110412'],
    [2, 'SAHYADRIYA TEXTILES INDIA PVT. LTD.', 'U68176GJ1988PTC156033'],
    [3, 'sahyadriya textiles', 'U48161TG1999PTC154389'],
    [4, 'Indrayani Textiles India Ltd', 'U95914UP2005PLC175487'],
    [5, 'M/s. Quillon Trading Ltd', 'U18201KL2015PLC112193'],
    [6, 'Nilgrica Textiles', 'U21877DL1996PLC154115'],
    [7, 'Westbroke Textiles India', 'U42714GJ2022PTC149594'],
    [8, 'Falconry Sofware India Pvt Ltd', 'U28346DL1997PTC181789'],
    [9, 'Blue Peak Infra India Limited', 'U26441RJ1988PLC100137'],
    [10, 'Everline Foods', 'U91543WB1991PTC100411'],
    [11, 'Yashdeep Logistics', 'U93293UP1990PTC158225'],
    [12, 'Zephyrus Textiles', 'U83648DL2019PTC167678'],
    [13, 'Devagiri Software', 'U58578KA1989PTC136031'],
    [14, 'u52469 tn 2007 ptc-116303', 'U52469TN2007PTC116303'],
    [15, '104110', 'U41667KA1994PTC104110'],
  ])('%i. "%s"', (_, query, first) => {
    expect(numbers(query)[0]).toBe(first)
  })

  test('12 also lists the company formerly called Zephyrus Textiles, second', () => {
    expect(numbers('Zephyrus Textiles')[1]).toBe('U48161TG1999PTC154389')
  })
})

describe('the 3 queries with no result', () => {
  test('a number one digit off matches nothing and only suggests', () => {
    const found = run('U52469TN2007PTC116304')
    expect(found.kind).toBe('none')
    expect(found.matches).toEqual([])
    expect(found.suggestion?.number).toBe('U52469TN2007PTC116303')
  })

  test('a company that is not in the data', () => {
    expect(run('Reliance Industries')).toMatchObject({ kind: 'none', matches: [] })
  })

  test('only a legal ending', () => {
    expect(run('private limited')).toMatchObject({ kind: 'too-short', matches: [] })
  })
})

describe('tightened rules', () => {
  test('"parvatiya": leftover words do not lift former names above current ones', () => {
    const fields = run('parvatiya').matches.map((m) => m.field)
    expect(fields).toContain('name')
    expect(fields).toContain('oldName')
    expect(fields.lastIndexOf('name')).toBeLessThan(fields.indexOf('oldName'))
  })

  test('words are not pooled across current and former name', () => {
    // Quillon Agro India was formerly Everline Foods
    expect(run('Quillon Everline')).toMatchObject({ kind: 'none', matches: [] })
    expect(numbers('Quillon Agro')).toContain('U91543WB1991PTC100411')
    expect(numbers('Everline Foods')).toContain('U91543WB1991PTC100411')
  })
})

describe('other ways of writing a name', () => {
  test.each([
    ['Bluepeak Infrastructure', 'Bluepeak Infra'],
    ['Kaveriya Electricals Co', 'Kaveriya Electricals'],
    ['Quillon Trading Company', 'Quillon Trading'],
  ])('"%s" finds the same as "%s"', (written, plain) => {
    expect(numbers(written).length).toBeGreaterThan(0)
    expect(numbers(written)).toEqual(numbers(plain))
  })

  test.each(['Bluepeak Infratech', 'Quillon Traders', 'Company Quillon Trading'])('"%s" is still not a match', (query) => {
    expect(run(query).matches).toEqual([])
  })

  test('typing the long forms never loses the company on the way', () => {
    for (const [full, number] of [
      ['Bluepeak Infrastructure', 'U86225WB2009PTC173706'],
      ['Quillon Trading Company', 'U18201KL2015PLC112193'],
      ['Quillon Agriculture', 'U91543WB1991PTC100411'],
    ]) {
      for (let length = 2; length <= full.length; length++) {
        const typed = full.slice(0, length).trim()
        expect(numbers(typed), typed).toContain(number)
      }
    }
  })
})

describe('what the screen needs', () => {
  test('counts companies sharing the first result\'s name', () => {
    expect(run('devgiri chemicals').sharedName).toEqual({ name: 'Devgiri Chemicals Private Limited', count: 5 })
    expect(run('devgiri').sharedName).toBeUndefined()
  })

  test('points to a company that used the name before', () => {
    const found = run('devgiri chemicals')
    const { at, number, count } = found.formerName!
    expect(count).toBe(1)
    expect(found.matches[at].company.number).toBe(number)
    expect(found.matches[at].field).toBe('oldName')
    expect(run('Everline Foods').formerName).toBeUndefined()
  })

  test('marks the matched part of a partial number only', () => {
    expect(run('104110').matches[0].numberPart).toEqual([15, 21])
    expect(run('U52469TN').matches[0].numberPart).toEqual([0, 8])
    expect(run('U52469TN2007PTC116303').matches[0].numberPart).toBeUndefined()
  })

  test('marks matched words, leaving "India" and the legal ending plain', () => {
    expect(highlight('Tarangini Chemicals (India) Private Limited', ['tarangini', 'chemicals'])).toEqual([
      { text: 'Tarangini Chemicals', marked: true },
      { text: ' (', marked: false },
      { text: 'India', marked: false },
      { text: ') ', marked: false },
      { text: 'Private', marked: false },
      { text: ' ', marked: false },
      { text: 'Limited', marked: false },
    ])
  })
})

describe('unusual input', () => {
  test.each(['', '   '])('empty "%s" browses every company, A to Z', (query) => {
    const found = run(query)
    expect(found.kind).toBe('browse')
    expect(found.matches).toHaveLength(600)
    const names = found.matches.map((m) => m.company.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  test.each(['a', 'Z', '&', '!!!', '😀', 'Pvt Ltd', '(P) Ltd.'])('"%s" asks for more', (query) => {
    expect(run(query)).toMatchObject({ kind: 'too-short', matches: [] })
  })

  test('very long input is refused without searching', () => {
    expect(run('devgiri chemicals '.repeat(20)).kind).toBe('too-long')
    expect(run('a'.repeat(100_000)).kind).toBe('too-long')
  })

  test('a number pasted inside a long sentence is found', () => {
    const query =
      'Hello, please share the latest filings for our client Chandika Textiles (CIN: U63241UP2023PTC100000) before Friday, thank you.'
    expect(query.length).toBeGreaterThan(100)
    expect(numbers(query)).toEqual(['U63241UP2023PTC100000'])
  })

  test('filters narrow results and report what they hid', () => {
    const found = run('devgiri chemicals', { state: 'Tamil Nadu' })
    expect(found.matches.map((m) => m.company.state)).toEqual(['Tamil Nadu', 'Tamil Nadu'])
    expect(found.hidden).toBeGreaterThan(0)

    const none = run('Everline Foods', { status: 'Strike Off' })
    expect(none).toMatchObject({ kind: 'none', hidden: 1 })
  })

  test('nothing matches, but one of the words does, shown as typed', () => {
    expect(run('Devgiri Rockets').narrower?.word).toBe('Devgiri')
    expect(run('DEVGIRI rockets').narrower?.word).toBe('DEVGIRI')
  })
})

describe('company numbers are never fuzzy', () => {
  test.each([
    ['one digit wrong', 'U52469TN2007PTC116304'],
    ['two digits swapped', 'U52469TN2007PTC113603'],
    ['one digit too many', 'U52469TN2007PTC1163033'],
    ['one digit missing from the middle', 'U52469TN207PTC116303'],
    ['letter O for zero', 'U52469TN2OO7PTC116303'],
    ['last six off by one', '116304'],
  ])('%s', (_, query) => {
    expect(run(query).matches).toEqual([])
  })

  test('the first part of a number lists matches', () => {
    expect(numbers('U52469TN')).toContain('U52469TN2007PTC116303')
    // All but the last digit is still a first part, not a wrong number
    expect(numbers('U52469TN2007PTC11630')).toEqual(['U52469TN2007PTC116303'])
  })

  test.each(['U524', 'U52469T', '1163'])('"%s" is too little of a number', (query) => {
    expect(run(query).kind).toBe('short-number')
  })
})

describe('every company can be found', () => {
  test('by its full current name', () => {
    const missing = companies.filter((c) => !numbers(c.name).includes(c.number))
    expect(missing.map((c) => c.name)).toEqual([])
  })

  test('by its full former name', () => {
    const missing = companies.filter((c) => c.oldName && !numbers(c.oldName).includes(c.number))
    expect(missing.map((c) => c.oldName)).toEqual([])
  })

  test('by its name written out in full', () => {
    const written = (name: string) =>
      name
        .replace(/\bInfra\b/, 'Infrastructure')
        .replace(/\bAgro\b/, 'Agriculture')
        .replace(/( Private)? Limited$/, ' Company')
    const missing = companies.filter((c) => !numbers(written(c.name)).includes(c.number))
    expect(missing.map((c) => c.name)).toEqual([])
  })

  test('typing "Devgiri P" still puts Devgiri Packaging first', () => {
    expect(run('Devgiri P').matches[0].company.name).toContain('Devgiri Packaging')
  })

  test('at every keystroke while its name is typed', () => {
    const cache = new Map<string, Set<string>>()
    const missing = new Set<string>()
    for (const company of companies) {
      for (let length = 2; length <= company.name.length; length++) {
        const typed = company.name.slice(0, length).trim()
        if (parseName(typed).words.join('').length < 2) continue
        if (!cache.has(typed)) cache.set(typed, new Set(numbers(typed)))
        if (!cache.get(typed)!.has(company.number)) missing.add(typed)
      }
    }
    expect([...missing].slice(0, 12), `${missing.size} partial queries lose the company`).toEqual([])
  }, 120_000)
})
