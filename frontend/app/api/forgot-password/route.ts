import { NextResponse } from 'next/server'
import { request } from '@/services/apiClient'

export async function POST(request: Request) {
  try {
    const { email } = await request.json()

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: 'Valid email address is required' },
        { status: 400 }
      )
    }

    // TODO: In a real app, you would:
    // 1. Look up the user by email
    // 2. Generate a password reset token
    // 3. Send an email with the reset link
    //
    // For now, we'll simulate success and return a message
    // to prevent email enumeration attacks

    // Simulate sending reset email
    await new Promise(resolve => setTimeout(resolve, 1000))

    return NextResponse.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.'
    })
  } catch (error: any) {
    console.error('Forgot password error:', error)
    return NextResponse.json(
      { success: false, message: 'Unable to process request. Please try again.' },
      { status: 500 }
    )
  }
}