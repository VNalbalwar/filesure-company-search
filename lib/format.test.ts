import { expect, test } from 'vitest'
import { age, date, numberPieces, rupees } from './format'

test('money in lakh and crore', () => {
  expect(rupees(200000)).toBe('₹2 lakh')
  expect(rupees(24000000)).toBe('₹2.4 crore')
  expect(rupees(49900000)).toBe('₹4.99 crore')
})

test('dates and ages', () => {
  expect(date('2007-07-28')).toBe('28 Jul 2007')
  const today = new Date(2026, 11, 23)
  expect(age('2007-07-28', today)).toBe('19 years')
  expect(age('2024-12-24', today)).toBe('1 year')
})

test('a company number splits without losing a character', () => {
  const pieces = numberPieces('U52469TN2007PTC116303', [15, 21])
  expect(pieces.map((p) => p.text).join('')).toBe('U52469TN2007PTC116303')
  expect(pieces.filter((p) => p.strong).map((p) => p.text).join('')).toBe('TN2007')
  expect(pieces.filter((p) => p.marked).map((p) => p.text).join('')).toBe('116303')
})
