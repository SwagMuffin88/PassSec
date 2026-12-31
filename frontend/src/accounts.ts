import { apiUrl } from './api'

export interface SavedAccount {
  id: string
  webAddress: string | null
  userName: string | null
  email: string | null
  securityLevelId: string
}

export async function requestEntries<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}/entries${path}`, {
    ...options,
    credentials: 'include',
    cache: 'no-store',
  })
  if (!response.ok) {
    if (response.status === 401) window.location.replace('/login')
    const result = await response.json().catch(() => null)
    throw new Error(result?.error || 'The account request failed. Please try again.')
  }
  return response.json()
}
