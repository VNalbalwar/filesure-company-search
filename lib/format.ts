const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// 24000000 -> "₹2.40 crore" (always two decimals), 1500000 -> "₹15 lakh"
export function rupees(amount: number): string {
  if (amount >= 1e7) return `₹${(amount / 1e7).toFixed(2)} crore`
  return `₹${Number((amount / 1e5).toFixed(2))} lakh`
}

// "2007-07-28" -> "28 Jul 2007"
export function date(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

export function age(iso: string, today = new Date()): string {
  const [year, month, day] = iso.split('-').map(Number)
  const before = today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)
  const years = today.getFullYear() - year - (before ? 1 : 0)
  return years < 1 ? 'under a year' : years === 1 ? '1 year' : `${years} years`
}

// A company number as [before, matched, after], to mark a partial search
export function splitNumber(number: string, [start, end]: [number, number] = [0, 0]) {
  return [number.slice(0, start), number.slice(start, end), number.slice(end)]
}
