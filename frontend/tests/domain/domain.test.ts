import { describe, expect, it, vi } from 'vitest'
import { toCsv } from '../../src/domain/csv.ts'
import { dayLabel, isValidPeriod, shiftPeriod, todayISO } from '../../src/domain/dates.ts'
import { currencySymbol, formatMoney, parseAmount } from '../../src/domain/money.ts'
import { insightsFor, rangeFor, rangeLabel, shiftRange, wholeShares } from '../../src/domain/insights.ts'
import { newId } from '../../src/domain/newId.ts'
import { searchExpenses } from '../../src/domain/search.ts'
import {
  compareWithLastMonth, monthTotals, newestFirst, pastNames, recentCategories, summarise, yearAverage,
} from '../../src/domain/summary.ts'
import type { Expense, Ledger } from '../../src/domain/types.ts'

let n = 0
const spend = (categoryId: string, date: string, cents: number, more: Partial<Expense> = {}): Expense =>
  ({ id: `e${n++}`, categoryId, date, cents, name: null, description: null, ...more })

const ledger = (expenses: Expense[]): Ledger => ({
  groups: [
    { id: 'occ', name: 'Occasional', nowAndThen: true, position: 2 },
    { id: 'ess', name: 'Essentials', nowAndThen: false, position: 0 },
  ],
  categories: [
    { id: 'food', groupId: 'ess', name: 'Groceries', hidden: false },
    { id: 'shoes', groupId: 'occ', name: 'Shoes', hidden: false },
    { id: 'old', groupId: 'occ', name: 'Old', hidden: true },
  ],
  expenses,
})

describe('amounts', () => {
  it.each([
    ['450', 45000], ['12.5', 1250], ['1,250.50', 125050], ['1,25,000', 12500000],
    ['12,50', 1250], ['1,250', 125000], [' 99 ', 9900], ['.5', 50], ['0.29', 29],
  ])('reads %s', (text, cents) => expect(parseAmount(text)).toBe(cents))

  it.each(['', '0', '-5', 'abc', '1.234', '1.2.3', '1,2,3', ',', '.', '99999999999', '1e5'])(
    'refuses %j', (text) => expect(parseAmount(text)).toBeNull())

  it('groups rupees the Indian way', () => expect(formatMoney(16769300, 'INR')).toBe('₹1,67,693'))

  it('shows decimals only when there are some', () => {
    expect(formatMoney(4200000, 'USD')).not.toContain('.00')
    expect(formatMoney(1250, 'USD')).toContain('12.50')
  })
})

describe('new ids', () => {
  it('are valid and different without a secure address', () => {
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
    const ids = [newId(), newId()]
    vi.unstubAllGlobals()
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(ids[0]).not.toBe(ids[1])
  })
})

describe('order and signs', () => {
  it('puts the latest date first and, within a day, what was added last', () => {
    const on = (id: string, date: string) => ({ id, date, categoryId: 'c', cents: 1, name: null, description: null })
    const added = [on('z', '2026-12-02'), on('a', '2026-12-05'), on('m', '2026-12-05'), on('b', '2026-12-05')]
    expect(newestFirst(added).map((e) => e.id)).toEqual(['b', 'm', 'a', 'z'])
  })
  it.each([['INR', '₹'], ['USD', '$'], ['EUR', '€']])('shows %s as %s', (currency, sign) =>
    expect(currencySymbol(currency)).toBe(sign))
})

describe('insights', () => {
  // 23 December 2026 is a Wednesday.
  const today = '2026-12-23'
  it('finds the Monday-to-Sunday week, the month and the year around a date', () => {
    expect(rangeFor('week', today)).toEqual({ view: 'week', start: '2026-12-21', end: '2026-12-27' })
    expect(rangeFor('week', '2026-12-21').start).toBe('2026-12-21')
    expect(rangeFor('week', '2026-12-27').start).toBe('2026-12-21')
    expect(rangeFor('week', '2027-01-01')).toEqual({ view: 'week', start: '2026-12-28', end: '2027-01-03' })
    expect(rangeFor('month', '2028-02-10')).toEqual({ view: 'month', start: '2028-02-01', end: '2028-02-29' })
    expect(rangeFor('year', today)).toEqual({ view: 'year', start: '2026-01-01', end: '2026-12-31' })
  })
  it('steps to the one before and after, across a year end', () => {
    expect(shiftRange(rangeFor('week', today), -1).start).toBe('2026-12-14')
    expect(shiftRange(rangeFor('week', today), 2).start).toBe('2027-01-04')
    expect(shiftRange(rangeFor('month', today), 1)).toEqual({ view: 'month', start: '2027-01-01', end: '2027-01-31' })
    expect(shiftRange(rangeFor('year', today), -1).start).toBe('2025-01-01')
  })
  it('names this week and last week, and dates the rest', () => {
    expect(rangeLabel(rangeFor('week', today), today)).toBe('This week')
    expect(rangeLabel(rangeFor('week', '2026-12-16'), today)).toBe('Last week')
    expect(rangeLabel(rangeFor('week', '2026-12-02'), today)).toMatch(/30.*6/)
    expect(rangeLabel(rangeFor('year', today), today)).toBe('2026')
  })

  const ledger: Ledger = {
    groups: [
      { id: 'life', name: 'Lifestyle', nowAndThen: false, position: 1 },
      { id: 'need', name: 'Essentials', nowAndThen: false, position: 0 },
    ],
    categories: [
      { id: 'rent', groupId: 'need', name: 'Rent', hidden: false },
      { id: 'out', groupId: 'life', name: 'Restaurants', hidden: false },
    ],
    expenses: [
      { id: '1', categoryId: 'out', cents: 50000, date: '2026-12-14', name: 'Dinner', description: null },
      { id: '2', categoryId: 'out', cents: 30000, date: '2026-12-15', name: null, description: null },
      { id: '3', categoryId: 'out', cents: 200000, date: '2026-12-17', name: 'Party', description: null },
      { id: '4', categoryId: 'out', cents: 80000, date: '2026-12-21', name: 'Dinner', description: null },
      { id: '5', categoryId: 'out', cents: 60050, date: '2026-12-22', name: ' dinner ', description: null },
      { id: '6', categoryId: 'rent', cents: 1000000, date: '2026-12-23', name: null, description: null },
    ],
  }

  it('sums a week still running and compares it with the same days of the week before', () => {
    const found = insightsFor(ledger, rangeFor('week', today), today)
    expect(found).toMatchObject({ total: 1140050, count: 3, partial: true, previous: 80000, dailyAverage: 380000 })
    expect(found.biggest?.id).toBe('6')
    expect(found.buckets.map((b) => b.cents)).toEqual([80000, 60050, 1000000, 0, 0, 0, 0])
  })
  it('keeps groups in their own order, ranks categories by amount, and counts names whatever their capitals', () => {
    const found = insightsFor(ledger, rangeFor('week', today), today)
    expect(found.groups.map((g) => [g.group.name, g.cents, g.count])).toEqual([['Essentials', 1000000, 1], ['Lifestyle', 140050, 2]])
    expect(found.categories.map((c) => [c.category.name, c.count])).toEqual([['Rent', 1], ['Restaurants', 2]])
    expect(found.names).toEqual([{ name: 'dinner', cents: 140050, count: 2 }])
  })
  it('compares a finished week with the whole week before, and has nothing to compare when that was empty', () => {
    const lastWeek = insightsFor(ledger, rangeFor('week', '2026-12-16'), today)
    expect(lastWeek).toMatchObject({ total: 280000, partial: false, previous: null, dailyAverage: 40000 })
    const finished = insightsFor(ledger, rangeFor('week', today), '2027-01-10')
    expect(finished).toMatchObject({ partial: false, previous: 280000 })
  })
  it('rounds a split to whole percentages that still add up to 100', () => {
    // 77.37, 10.49 and 12.14: the spare point goes to the one that lost most to rounding down.
    expect(wholeShares([129420, 17553, 20300])).toEqual([77, 11, 12])
    expect(wholeShares([1, 1, 1])).toEqual([34, 33, 33])
    expect(wholeShares([999, 1])).toEqual([100, 0])
    expect(wholeShares([0, 0])).toEqual([0, 0])
    expect(wholeShares([])).toEqual([])
  })
  it('gives a bar for every month of a year and every day of a month', () => {
    expect(insightsFor(ledger, rangeFor('year', today), today).buckets.map((b) => b.cents)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1420050])
    const month = insightsFor(ledger, rangeFor('month', today), today).buckets
    expect(month).toHaveLength(31)
    expect(month[13]).toMatchObject({ key: '2026-12-14', label: '14', cents: 50000 })
  })
})

describe('search', () => {
  const ledger: Ledger = {
    groups: [{ id: 'g1', name: 'Lifestyle', nowAndThen: false, position: 0 }],
    categories: [{ id: 'c1', groupId: 'g1', name: 'Restaurants', hidden: false }],
    expenses: [
      { id: 'a', categoryId: 'c1', cents: 86000, date: '2026-12-01', name: 'Dinner with Ravi', description: null },
      { id: 'b', categoryId: 'c1', cents: 125050, date: '2026-11-01', name: null, description: 'Team lunch' },
      { id: 'c', categoryId: 'gone', cents: 8600, date: '2026-10-01', name: 'Chai', description: null },
    ],
  }
  const find = (query: string) => searchExpenses(ledger, query).map((e) => e.id)

  it('looks in the name, category, group and description, whatever the capitals', () => {
    expect(find('DINNER')).toEqual(['a'])
    expect(find('restaurants')).toEqual(['a', 'b'])
    expect(find('lifestyle')).toEqual(['a', 'b'])
    expect(find('team')).toEqual(['b'])
  })
  it('needs every word to match', () => {
    expect(find('dinner ravi')).toEqual(['a'])
    expect(find('dinner lunch')).toEqual([])
  })
  it('finds an amount exactly or by its whole part, not by a few of its digits', () => {
    expect(find('860')).toEqual(['a'])
    expect(find('86')).toEqual(['c'])
    expect(find('1,250.50')).toEqual(['b'])
    expect(find('1250')).toEqual(['b'])
    expect(find('1250.75')).toEqual([])
  })
  it('finds nothing for an empty search, and survives an expense whose category is gone', () => {
    expect(find('   ')).toEqual([])
    expect(find('chai')).toEqual(['c'])
    // A word is found inside longer ones too.
    expect(find('tea')).toEqual(['b'])
  })
})

describe('day headings and name suggestions', () => {
  it('says Today and Yesterday, also across a month end, and dates the rest', () => {
    expect(dayLabel('2026-03-01', '2026-03-01')).toBe('Today')
    expect(dayLabel('2026-02-28', '2026-03-01')).toBe('Yesterday')
    expect(dayLabel('2026-02-27', '2026-03-01')).toMatch(/27/)
    expect(dayLabel('2026-02-27', '2026-03-01')).not.toMatch(/2026|day$/)
    expect(dayLabel('2025-12-31', '2026-03-01')).toMatch(/2025/)
  })
  it('offers each past name once, the latest first, and skips blank ones', () => {
    const named = (id: string, name: string | null) => ({ id, name, date: '2026-12-05', categoryId: 'c', cents: 1, description: null })
    const added = [named('1', 'Dinner'), named('2', 'Lunch'), named('3', null), named('4', ' dinner '), named('5', '  ')]
    expect(pastNames(added)).toEqual(['dinner', 'Lunch'])
    expect(pastNames(added, 1)).toEqual(['dinner'])
  })
})

describe('dates', () => {
  it('uses the day on this device', () =>
    expect(todayISO(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01'))
  it('moves across years', () => {
    expect(shiftPeriod('2026-01', -1)).toBe('2025-12')
    expect(shiftPeriod('2026-12', 1)).toBe('2027-01')
    expect(shiftPeriod('2026', -1)).toBe('2025')
  })
  it('accepts only real periods', () => {
    expect(['2026', '2026-12'].every(isValidPeriod)).toBe(true)
    expect(['2026-13', '26', 'x', '', null].some(isValidPeriod)).toBe(false)
  })
})

describe('summary', () => {
  const data = ledger([
    spend('food', '2026-12-01', 1000), spend('food', '2026-12-31', 500),
    spend('shoes', '2026-12-18', 6500), spend('old', '2026-12-02', 100),
    spend('food', '2026-11-30', 9999), spend('shoes', '2027-01-01', 7777),
  ])

  it('counts only the chosen month, including its first and last day', () => {
    const s = summarise(data, '2026-12')
    expect([s.cents, s.count, s.regularCents]).toEqual([8100, 4, 1500])
    expect(s.groups.map((g) => [g.group.name, g.cents, g.count]))
      .toEqual([['Essentials', 1500, 2], ['Occasional', 6600, 2]])
  })
  it('keeps hidden categories in the totals', () =>
    expect(summarise(data, '2026-12').groups[1]!.categories.map((c) => c.category.name)).toEqual(['Shoes', 'Old']))
  it('gives the last date across all time', () =>
    expect(summarise(data, '2026-12').groups[1]!.categories[0]!.lastDate).toBe('2027-01-01'))
  it('moves past expenses with their category', () => {
    const moved = { ...data, categories: data.categories.map((c) => ({ ...c, groupId: 'ess' })) }
    expect(summarise(moved, '2026-12').groups.map((g) => g.cents)).toEqual([8100, 0])
  })
  it('has no regular total when no group is now and then', () => {
    const plain = { ...data, groups: data.groups.map((g) => ({ ...g, nowAndThen: false })) }
    expect(summarise(plain, '2026-12').regularCents).toBeNull()
  })
  it('gives monthly totals that add up to the year', () => {
    const totals = monthTotals(data.expenses, '2026')
    expect([totals[10], totals[11]]).toEqual([9999, 8100])
    expect(totals.reduce((a, b) => a + b)).toBe(summarise(data, '2026').cents)
  })
  it('offers recent categories without hidden ones', () =>
    expect(recentCategories(data).map((c) => c.name)).toEqual(['Shoes', 'Groceries']))
})

describe('comparing with last month', () => {
  const e = [spend('food', '2026-11-05', 1000), spend('food', '2026-11-28', 5000), spend('food', '2026-12-05', 1500)]
  it('uses the same days for the current month', () =>
    expect(compareWithLastMonth(e, '2026-12', '2026-12-23')).toBe(500))
  it('uses whole months for past ones', () =>
    expect(compareWithLastMonth(e, '2026-12', '2027-01-10')).toBe(-4500))
  it('covers all of February on 31 March', () => {
    const f = [spend('food', '2026-02-28', 1000), spend('food', '2026-03-31', 1000)]
    expect(compareWithLastMonth(f, '2026-03', '2026-03-31')).toBe(0)
  })
  it('says nothing when last month is empty', () =>
    expect(compareWithLastMonth(e, '2026-11', '2026-12-23')).toBeNull())
})

describe('yearly average', () => {
  const e = [spend('food', '2026-10-05', 3000), spend('food', '2026-12-05', 3000)]
  it('starts at the first month used', () => expect(yearAverage(e, '2026', '2026-12-23')).toBe(2000))
  it('runs to December for past years', () =>
    expect(yearAverage([spend('food', '2025-11-05', 3000)], '2025', '2026-03-01')).toBe(1500))
  it('is a whole amount', () =>
    expect(yearAverage([spend('food', '2025-10-05', 10000)], '2025', '2026-03-01')).toBe(3300))
  it('is zero for an empty year', () => expect(yearAverage(e, '2024', '2026-12-23')).toBe(0))
})

describe('download', () => {
  it('quotes text and defuses formulas', () => {
    const csv = toCsv(ledger([spend('shoes', '2026-12-18', 650050,
      { name: '=HYPERLINK("x")', description: 'Old pair, "worn" out' })]), 'INR')
    expect(csv.split('\r\n')).toEqual([
      'Date,Group,Category,Name,Description,Amount,Currency',
      `2026-12-18,Occasional,Shoes,"'=HYPERLINK(""x"")","Old pair, ""worn"" out",6500.50,INR`,
    ])
  })
})
