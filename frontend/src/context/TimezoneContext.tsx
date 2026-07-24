import { createContext, useContext, useState, type ReactNode } from 'react'

const TZ_KEY = 'pharmcat_timezone'

function browserTz(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

export function allTimezones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf(k: string): string[] })
      .supportedValuesOf('timeZone')
  } catch {
    return [browserTz()]
  }
}

interface TimezoneContextType {
  timezone: string
  setTimezone: (tz: string) => void
}

const TimezoneContext = createContext<TimezoneContextType | null>(null)

export function TimezoneProvider({ children }: { children: ReactNode }) {
  const [timezone, _set] = useState<string>(
    () => localStorage.getItem(TZ_KEY) ?? browserTz()
  )

  function setTimezone(tz: string) {
    localStorage.setItem(TZ_KEY, tz)
    _set(tz)
  }

  return (
    <TimezoneContext.Provider value={{ timezone, setTimezone }}>
      {children}
    </TimezoneContext.Provider>
  )
}

export function useTimezone() {
  const ctx = useContext(TimezoneContext)
  if (!ctx) throw new Error('useTimezone must be used within TimezoneProvider')
  return ctx
}
