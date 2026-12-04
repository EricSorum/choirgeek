import { redirect } from 'next/navigation'
import { RegisterForm } from '@/components/AuthForms'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Create Account',
}

export default async function RegisterPage() {
  const user = await getCurrentUser()
  if (user) redirect('/catalog')

  return (
    <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Join ChoirGeek</h1>
        <p className="mt-1 text-sm text-stone-600">
          Build your personal choral library and share notes with fellow musicians.
        </p>
        <div className="mt-6">
          <RegisterForm />
        </div>
      </div>
    </main>
  )
}
