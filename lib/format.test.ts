import { expect, test } from 'vitest'
import { age, date, rupees, splitNumber } from './format'

test('money in lakh and crore', () => {
  expect(rupees(200000)).toBe('₹2 lakh')
  expect(rupees(1500000)).toBe('₹15 lakh')
  expect(rupees(49900000)).toBe('₹4.99 crore')
})

test('crore always has two decimals, so amounts line up', () => {
  expect(rupees(35100000)).toBe('₹3.51 crore')
  expect(rupees(24000000)).toBe('₹2.40 crore')
  expect(rupees(10000000)).toBe('₹1.00 crore')
})

test('dates and ages', () => {
  expect(date('2007-07-28')).toBe('28 Jul 2007')
  const today = new Date(2026, 11, 23)
  expect(age('2007-07-28', today)).toBe('19 years')
  expect(age('2024-12-24', today)).toBe('1 year')
})

test('a company number splits around the matched part', () => {
  expect(splitNumber('U52469TN2007PTC116303', [15, 21])).toEqual(['U52469TN2007PTC', '116303', ''])
  expect(splitNumber('U52469TN2007PTC116303', [0, 8])).toEqual(['', 'U52469TN', '2007PTC116303'])
  expect(splitNumber('U52469TN2007PTC116303')).toEqual(['', '', 'U52469TN2007PTC116303'])
})
