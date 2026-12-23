import { useState } from 'react'
import { readTheme, saveTheme, type Theme } from '../../ui/theme.ts'

const CHOICES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Same as device' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

/** Light or dark, remembered on this device only. */
export function AppearanceSetting() {
  const [theme, setTheme] = useState(readTheme)
  return (
    <section className="card padded">
      <span className="label" id="appearance-label">Appearance</span>
      <div className="chips" role="group" aria-labelledby="appearance-label">
        {CHOICES.map(({ value, label }) => (
          <button key={value} type="button" className="chip" aria-pressed={value === theme}
            onClick={() => { saveTheme(value); setTheme(value) }}>
            {label}
          </button>
        ))}
      </div>
      <p className="muted">Remembered on this device.</p>
    </section>
  )
}
