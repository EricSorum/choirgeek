import { redirect } from 'next/navigation'
import { AccountProfileForm } from '@/components/AuthForms'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Account Settings',
}

export default async function AccountPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/account')

  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Account Settings</h1>
        <p className="mt-1 text-sm text-stone-600">
          Signed in as <span className="font-medium text-stone-800">{user.email}</span> (@{user.username})
        </p>
        <div className="mt-6">
          <AccountProfileForm user={user} />
        </div>
      </div>
    </main>
  )
}
