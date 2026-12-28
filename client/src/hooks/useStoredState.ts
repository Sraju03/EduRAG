import { useEffect, useState } from 'react'

/** useState that is remembered in local storage. */
export function useStoredState<T>(key: string, initial: T, revive: (saved: T) => T = (saved) => saved) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved ? revive(JSON.parse(saved) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      console.warn(`Could not save ${key}: browser storage is full or disabled.`)
    }
  }, [key, value])
  return [value, setValue] as const
}
