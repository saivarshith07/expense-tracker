import { CURRENCIES } from '../../domain/money.ts'

type Props = { id: string; value: string; disabled?: boolean; onChange: (currency: string) => void }

const names = new Intl.DisplayNames(undefined, { type: 'currency' })

export function CurrencySelect({ value, onChange, ...control }: Props) {
  return (
    <select {...control} value={value} onChange={(e) => onChange(e.target.value)}>
      {CURRENCIES.map((code) => <option key={code} value={code}>{names.of(code)} ({code})</option>)}
    </select>
  )
}
