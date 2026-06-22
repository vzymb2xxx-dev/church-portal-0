import { useTheme, useAccent, ThemeModeSelector, AccentPicker, CurrencySelector } from '../lib/ui'

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { accent, setAccent, accents } = useAccent()

  return (
    <div className="space-y-8">
      <h1 className="text-lg font-semibold text-ink">Settings</h1>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Appearance</h2>
        <ThemeModeSelector theme={theme} setTheme={setTheme} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Accent color</h2>
        <AccentPicker accent={accent} setAccent={setAccent} accents={accents} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Currency symbol</h2>
        <CurrencySelector />
      </section>
    </div>
  )
}
