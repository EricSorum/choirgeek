import type { Metadata } from 'next'
import React from 'react'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { getCurrentUser } from '@/lib/auth'
import './globals.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: {
    default: 'ChoirGeek — Community Choral Repertoire Database',
    template: '%s | ChoirGeek',
  },
  description:
    'Discover choral works, compare voicings and editions, read conductor/singer/listener reviews, and organize your repertoire lists.',
}

export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <SiteHeader user={user} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  )
}
