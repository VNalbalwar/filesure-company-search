const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// 24000000 -> "₹2.4 crore", 1500000 -> "₹15 lakh"
export function rupees(amount: number): string {
  const [unit, size] = amount >= 1e7 ? ['crore', 1e7] : ['lakh', 1e5]
  return `₹${Number((amount / Number(size)).toFixed(2))} ${unit}`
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

// A number in pieces: state and year stand out, and a partial match is marked
export function numberPieces(number: string, matched?: [number, number]) {
  const stops = [0, 6, 12, number.length, ...(matched ?? [])]
  const cuts = [...new Set(stops)].sort((a, b) => a - b)
  return cuts.slice(0, -1).map((from, i) => ({
    text: number.slice(from, cuts[i + 1]),
    strong: from >= 6 && from < 12,
    marked: !!matched && from >= matched[0] && from < matched[1],
  }))
}
