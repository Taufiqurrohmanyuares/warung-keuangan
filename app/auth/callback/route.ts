import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isEmailAllowed } from '@/lib/security'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') ?? '/dashboard'
  const next = rawNext.startsWith('/') ? rawNext : '/dashboard'
  const oauthError = searchParams.get('error_description') || searchParams.get('error')

  const forwardedHost = request.headers.get('x-forwarded-host')
  const isLocalEnv = process.env.NODE_ENV === 'development'
  const baseUrl = !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin

  if (oauthError) {
    return NextResponse.redirect(`${baseUrl}/login?error=${encodeURIComponent(oauthError)}`)
  }

  if (code) {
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

    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (error || !data.user) {
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent(error?.message || 'CouldNotAuthenticate')}`
      )
    }

    // Tolak email yang tidak ada dalam ALLOWED_LOGIN_EMAILS (jika diatur)
    if (!isEmailAllowed(data.user.email)) {
      await supabase.auth.signOut()
      const deniedRes = NextResponse.redirect(`${baseUrl}/login?error=AksesDitolak`)
      cookiesToApply.forEach(({ name, value, options }) => deniedRes.cookies.set(name, value, options))
      return deniedRes
    }

    // Jika akun mengaktifkan 2FA (MFA), arahkan ke verifikasi OTP 6 digit dulu
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    const requiresMfa = aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2'
    const target = requiresMfa ? '/verify-mfa' : next

    const response = NextResponse.redirect(`${baseUrl}${target}`)
    cookiesToApply.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options)
    })
    return response
  }

  return NextResponse.redirect(`${baseUrl}/login?error=CouldNotAuthenticate`)
}