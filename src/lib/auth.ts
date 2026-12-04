import { cookies, headers } from 'next/headers'
import { getPayloadClient } from './payload'
import type { User } from '@/payload-types'

export const PAYLOAD_COOKIE_NAME = 'payload-token'

export async function getCurrentUser(): Promise<User | null> {
  const payload = await getPayloadClient()
  const requestHeaders = await headers()
  const result = await payload.auth({ headers: requestHeaders })
  return (result.user as User | null) ?? null
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies()
  cookieStore.set(PAYLOAD_COOKIE_NAME, token, {
    httpOnly: true,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 14,
  })
}

export async function clearAuthCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(PAYLOAD_COOKIE_NAME)
}
