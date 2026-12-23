import { monthOf, shiftPeriod, todayISO } from '../domain/dates.ts'
import { newId } from '../domain/newId.ts'
import type { Expense, Ledger } from '../domain/types.ts'

type Sample = [day: number, category: string, amount: number, name?: string, description?: string]

const EVERY_MONTH: Sample[] = [
  [1, 'Rent', 14000], [3, 'Groceries', 2350], [5, 'Bills', 1480, 'Electricity'], [8, 'Restaurants', 1250, 'Dinner with friends'],
  [12, 'Groceries', 1890], [14, 'Fuel & transport', 1500], [16, 'Entertainment', 499, 'Streaming'], [19, 'Toiletries', 420, 'Soap and face wash'],
  [21, 'Restaurants', 860],
]
/** By how many months ago. */
const NOW_AND_THEN: Record<number, Sample[]> = {
  0: [[9, 'Bike servicing', 3500, 'Bike service', 'Oil change, brake pads'], [18, 'Shoes', 6500, 'Running shoes', 'Old pair worn out']],
  1: [[11, 'Skincare', 1899, 'Vitamin C serum']],
  2: [[6, 'Clothes', 4200, 'Festival dress'], [24, 'Gifts', 1500, 'Birthday gift']],
  4: [[17, 'Bike servicing', 2800, 'Bike service']],
  5: [[10, 'Medical', 1800, 'Dentist']],
}

/** Six months of made-up spending, so the demo has something to show. */
export function sampleExpenses(ledger: Ledger, today = todayISO()): Expense[] {
  const ids = new Map(ledger.categories.map((c) => [c.name, c.id]))
  return [0, 1, 2, 3, 4, 5].flatMap((ago) => {
    const month = shiftPeriod(monthOf(today), -ago)
    return [...EVERY_MONTH, ...(NOW_AND_THEN[ago] ?? [])].map(([day, category, amount, name, description]): Expense => ({
      id: newId(), categoryId: ids.get(category)!, cents: amount * 100,
      date: `${month}-${String(day).padStart(2, '0')}`, name: name ?? null, description: description ?? null,
    }))
  }).filter((e) => e.date <= today)
}
