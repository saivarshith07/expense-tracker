/** The address as it is stored and compared, or null if it isn't a full one. */
export function readEmail(text: string): string | null {
  const address = text.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : null
}
