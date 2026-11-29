'use client'

import { AppRouter } from '@/components/app-router'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <AppRouter />
        <div>
          <button
            onClick={() => router.push('/api/auth/google')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg py-3 px-4 shadow-md transition-colors"
          >
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  )
}
