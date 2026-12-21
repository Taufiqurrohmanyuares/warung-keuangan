import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import {
  checkRateLimit,
  getClientIp,
  isEmailAllowed,
  isPublicSignupAllowed,
  validateStrongPassword,
} from '@/lib/security'

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers)
    const rl = checkRateLimit(`register-ip:${ip}`, 5, 30 * 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${rl.retryAfterSec} detik.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      )
    }

    if (!isPublicSignupAllowed()) {
      return NextResponse.json(
        { error: 'Pendaftaran akun baru sedang ditutup oleh pemilik sistem.' },
        { status: 403 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const namaToko = typeof body.namaToko === 'string' ? body.namaToko.trim().slice(0, 80) : ''

    if (!email || !namaToko) {
      return NextResponse.json({ error: 'Nama warung dan email wajib diisi.' }, { status: 400 })
    }

    if (!isEmailAllowed(email)) {
      return NextResponse.json(
        { error: 'Email ini tidak diizinkan untuk mendaftar.' },
        { status: 403 }
      )
    }

    const pwError = validateStrongPassword(password)
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 })
    }

    const { origin } = new URL(request.url)
    const forwardedHost = request.headers.get('x-forwarded-host')
    const baseUrl = process.env.NODE_ENV !== 'development' && forwardedHost ? `https://${forwardedHost}` : origin

    const cookiesToApply: { name: string; value: string; options: CookieOptions }[] = []

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
            cookiesToSet.forEach((c) => {
              request.cookies.set(c.name, c.value)
              cookiesToApply.push(c)
            })
          },
        },
      }
    )

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${baseUrl}/auth/callback`,
        data: { nama_toko: namaToko },
      },
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const response = NextResponse.json({
      success: true,
      needsEmailConfirmation: !data.session,
      message: 'Pendaftaran berhasil! Silakan cek kotak masuk email Anda untuk memverifikasi akun sebelum masuk.',
    })

    cookiesToApply.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options)
    })

    return response
  } catch (error) {
    console.error('Register guard error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan saat mendaftar.' }, { status: 500 })
  }
}
