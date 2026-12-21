import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isEmailAllowed } from '@/lib/security'

// Middleware ini memverifikasi sesi login, allowlist email, konfirmasi email, dan 2FA (MFA).
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname
  const isProtected =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/transactions') ||
    pathname.startsWith('/kasir') ||
    pathname.startsWith('/debts') ||
    pathname.startsWith('/products') ||
    pathname.startsWith('/categories') ||
    pathname.startsWith('/tutup-kasir') ||
    pathname.startsWith('/profile')

  if (!user && isProtected) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && isProtected) {
    // 1. Cek allowlist email jika ALLOWED_LOGIN_EMAILS diatur
    if (!isEmailAllowed(user.email)) {
      await supabase.auth.signOut()
      return NextResponse.redirect(new URL('/login?error=AksesDitolak', request.url))
    }

    // 2. Pastikan email sudah terverifikasi
    if (!user.email_confirmed_at) {
      return NextResponse.redirect(new URL('/login?error=EmailBelumTerverifikasi', request.url))
    }

    // 3. Jika user mengaktifkan 2FA (Authenticator TOTP), wajib verifikasi OTP (AAL2)
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2') {
      return NextResponse.redirect(new URL('/verify-mfa', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/transactions/:path*',
    '/kasir/:path*',
    '/debts/:path*',
    '/products/:path*',
    '/categories/:path*',
    '/tutup-kasir/:path*',
    '/profile/:path*',
  ],
}
