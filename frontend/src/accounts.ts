export interface SavedAccount {
  id: string
  webAddress: string | null
  userName: string | null
  email: string | null
  securityLevelId: string
}

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')

export async function requestEntries<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}/entries${path}`, {
    ...options,
    credentials: 'include',
    cache: 'no-store',
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(result?.error || 'The account request failed. Please try again.')
  }
  return response.json()
}
