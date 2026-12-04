import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/AuthForms'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Sign In',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const user = await getCurrentUser()
  if (user) redirect('/catalog')

  const sp = await searchParams
  const nextPath = typeof sp.next === 'string' ? sp.next : '/catalog'

  return (
    <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Sign in to ChoirGeek</h1>
        <p className="mt-1 text-sm text-stone-600">
          Rate works, save personal repertoire lists, and share your perspective.
        </p>
        <div className="mt-6">
          <LoginForm nextPath={nextPath} />
        </div>
      </div>
    </main>
  )
}
