import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { checkRateLimit, getClientIp, isEmailAllowed } from '@/lib/security'

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers)
    const body = await request.json().catch(() => ({}))
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json({ error: 'Email dan password wajib diisi.' }, { status: 400 })
    }

    // Proteksi brute-force: maks 5 percobaan per 15 menit per IP + email
    const ipLimit = checkRateLimit(`login-ip:${ip}`, 20, 15 * 60_000)
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan login. Coba lagi dalam ${ipLimit.retryAfterSec} detik.` },
        { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSec) } }
      )
    }

    const emailLimit = checkRateLimit(`login-email:${ip}:${email}`, 5, 15 * 60_000)
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan gagal untuk akun ini. Coba lagi dalam ${emailLimit.retryAfterSec} detik.` },
        { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSec) } }
      )
    }

    // Cek allowlist email (jika ALLOWED_LOGIN_EMAILS diatur di .env.local)
    if (!isEmailAllowed(email)) {
      return NextResponse.json(
        { error: 'Akses ditolak. Akun ini tidak terdaftar dalam daftar pengguna yang diizinkan.' },
        { status: 403 }
      )
    }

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

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error || !data.user) {
      return NextResponse.json(
        { error: 'Email atau password salah, atau akun belum terverifikasi.' },
        { status: 401 }
      )
    }

    // Pastikan email sudah terverifikasi
    if (!data.user.email_confirmed_at) {
      await supabase.auth.signOut()
      return NextResponse.json(
        {
          error: 'Email Anda belum diverifikasi. Silakan cek kotak masuk email untuk verifikasi terlebih dahulu.',
          needsVerification: true,
        },
        { status: 403 }
      )
    }

    // Cek apakah akun mengaktifkan Verifikasi 2 Langkah (MFA TOTP)
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    const requiresMfa = aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2'

    const response = NextResponse.json({
      success: true,
      requiresMfa,
      redirectTo: requiresMfa ? '/verify-mfa' : '/dashboard',
    })

    cookiesToApply.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options)
    })

    return response
  } catch (error) {
    console.error('Login guard error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan saat memproses login.' }, { status: 500 })
  }
}
