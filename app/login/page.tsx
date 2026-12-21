'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import LogoIcon from '@/components/LogoIcon'
import { Mail, Lock, Store, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [namaToko, setNamaToko] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const err = params.get('error_description') || params.get('error')
    if (err) {
      if (err === 'CouldNotAuthenticate') {
        setError('Login Google gagal. Silakan coba lagi.')
      } else if (err === 'AksesDitolak') {
        setError('Akses ditolak. Email ini tidak terdaftar dalam daftar pengguna yang diizinkan.')
      } else if (err === 'EmailBelumTerverifikasi') {
        setError('Email Anda belum diverifikasi. Silakan cek kotak masuk email untuk konfirmasi terlebih dahulu.')
      } else {
        setError(err)
      }
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setInfo('')

    try {
      if (mode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, namaToko }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setError(data.error || 'Pendaftaran gagal. Silakan coba lagi.')
          setLoading(false)
          return
        }
        setInfo(data.message || 'Pendaftaran berhasil! Silakan cek email untuk verifikasi, lalu masuk.')
        setMode('login')
        setPassword('')
        setLoading(false)
        return
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Login gagal. Periksa email dan password Anda.')
        setLoading(false)
        return
      }

      router.push(data.redirectTo || '/dashboard')
      router.refresh()
    } catch {
      setError('Gagal terhubung ke server. Periksa koneksi internet Anda.')
      setLoading(false)
    }
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          prompt: 'select_account',
        },
      },
    })
    if (error) {
      setError(error.message)
      setGoogleLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] w-full bg-bg relative overflow-x-hidden flex flex-col px-4 sm:px-6 lg:px-10 py-6 overflow-y-auto font-sans">
      {/* Aksen latar lembut & cerah */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-sky-200/35 dark:bg-sky-900/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/4 w-[360px] h-[360px] rounded-full bg-amber-200/25 dark:bg-amber-900/10 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-[960px] m-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

        {/* ===================== KIRI: LOGO & BRAND RINGKAS (DESKTOP) ===================== */}
        <div className="hidden lg:flex lg:col-span-6 flex-col items-start justify-center space-y-5 pr-4">
          <div className="w-24 h-24 rounded-3xl bg-card border border-ln shadow-[0_10px_30px_rgba(2,132,199,0.10)] flex items-center justify-center p-3.5">
            <LogoIcon className="w-full h-full" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <h1 className="text-[38px] font-extrabold tracking-tight text-ink leading-none">
                WarungPOS
              </h1>
              <span className="px-2.5 py-1 rounded-lg bg-so text-br text-[11px] font-bold tracking-wide">
                UMKM
              </span>
            </div>
            <p className="text-[16px] text-mu leading-relaxed max-w-sm">
              Kasir &amp; pembukuan harian untuk warung modern.
            </p>
          </div>
          <p className="text-[12px] text-mu/60 pt-2">© 2026 WarungPOS</p>
        </div>

        {/* ===================== KANAN: KARTU FORM ===================== */}
        <div className="lg:col-span-6 w-full flex flex-col items-center lg:items-end">
          <div className="w-full max-w-[400px]">

            <div className="w-full bg-card border border-ln rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_36px_rgba(15,23,42,0.06)]">

              {/* Brand Header khusus Mobile */}
              <div className="flex lg:hidden items-center gap-3 pb-4 mb-4 border-b border-ln">
                <LogoIcon className="w-11 h-11 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-[18px] font-extrabold tracking-tight text-ink leading-tight">WarungPOS</h2>
                  <p className="text-[12px] text-mu leading-snug">Kasir &amp; pembukuan harian warung</p>
                </div>
              </div>

              {/* Heading khusus Desktop */}
              <div className="hidden lg:block mb-4">
                <h2 className="text-[19px] font-extrabold tracking-tight text-ink">
                  {mode === 'login' ? 'Selamat datang kembali' : 'Buat akun baru'}
                </h2>
                <p className="text-[12.5px] text-mu mt-0.5">
                  {mode === 'login' ? 'Masuk untuk membuka kasir & laporan Anda.' : 'Isi data singkat di bawah untuk memulai.'}
                </p>
              </div>

              {/* Tab Masuk / Daftar */}
              <div className="grid grid-cols-2 bg-bg border border-ln rounded-xl p-1 text-[13px] font-semibold mb-4">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setInfo('') }}
                  className={`h-9 rounded-lg transition-all outline-none ${
                    mode === 'login'
                      ? 'bg-card text-ink font-bold shadow-sm'
                      : 'text-mu hover:text-ink'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); setInfo('') }}
                  className={`h-9 rounded-lg transition-all outline-none ${
                    mode === 'register'
                      ? 'bg-card text-ink font-bold shadow-sm'
                      : 'text-mu hover:text-ink'
                  }`}
                >
                  Daftar
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && (
                  <div>
                    <label className="block text-[12px] font-semibold text-ink mb-1">Nama Warung / Toko</label>
                    <div className="relative">
                      <Store className="absolute left-3 top-1/2 -translate-y-1/2 text-mu w-4 h-4" />
                      <input
                        type="text"
                        placeholder="Contoh: Warung Bu Sari"
                        value={namaToko}
                        onChange={(e) => setNamaToko(e.target.value)}
                        className="w-full h-10 pl-9 pr-3 bg-card border border-ln rounded-xl text-[13.5px] text-ink placeholder:text-mu/60 outline-none focus:border-br focus:ring-2 focus:ring-br/15 transition-all"
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[12px] font-semibold text-ink mb-1">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-mu w-4 h-4" />
                    <input
                      type="email"
                      placeholder="nama@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-10 pl-9 pr-3 bg-card border border-ln rounded-xl text-[13.5px] text-ink placeholder:text-mu/60 outline-none focus:border-br focus:ring-2 focus:ring-br/15 transition-all"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[12px] font-semibold text-ink">Password</label>
                    {mode === 'login' && (
                      <Link href="/forgot-password" className="text-[12px] font-semibold text-br hover:text-dk hover:underline">
                        Lupa password?
                      </Link>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-mu w-4 h-4" />
                    <input
                      type="password"
                      placeholder={mode === 'register' ? 'Min. 8 karakter (huruf & angka)' : 'Masukkan password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-10 pl-9 pr-3 bg-card border border-ln rounded-xl text-[13.5px] text-ink placeholder:text-mu/60 outline-none focus:border-br focus:ring-2 focus:ring-br/15 transition-all"
                      minLength={mode === 'register' ? 8 : 6}
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div className="px-3 py-2.5 bg-rs border border-rd/20 rounded-xl text-[12.5px] font-medium text-rd">
                    {error}
                  </div>
                )}
                {info && (
                  <div className="px-3 py-2.5 bg-so border border-br/20 rounded-xl text-[12.5px] font-medium text-br">
                    {info}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 mt-1 bg-br hover:bg-dk text-white rounded-xl text-[13.5px] font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 outline-none"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Daftar Sekarang'}
                </button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-3 my-4">
                <div className="h-px bg-ln flex-1" />
                <span className="text-[11px] font-medium text-mu">atau</span>
                <div className="h-px bg-ln flex-1" />
              </div>

              {/* Google OAuth */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading}
                className="w-full h-10 flex items-center justify-center gap-2.5 bg-card border border-ln rounded-xl text-[13px] font-semibold text-ink hover:bg-bg transition-colors disabled:opacity-50 outline-none"
              >
                <svg width="16" height="16" viewBox="0 0 48 48">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.4-.1-2.4-.4-3.5z"/>
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l6-6C34.6 6.1 29.6 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"/>
                  <path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.9 14.1-5.1l-6.5-5.5C29.5 35.3 26.9 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.6 5.1C9.4 39.6 16.1 44 24 44z"/>
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.4l6.5 5.5C41.5 36 44 30.5 44 24c0-1.4-.1-2.4-.4-3.5z"/>
                </svg>
                {googleLoading ? 'Menghubungkan...' : mode === 'login' ? 'Lanjutkan dengan Google' : 'Daftar dengan Google'}
              </button>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-1 mt-3.5 text-[12px] text-mu">
              <span>
                {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
                <button
                  type="button"
                  onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setInfo('') }}
                  className="text-br font-bold hover:text-dk hover:underline"
                >
                  {mode === 'login' ? 'Daftar gratis' : 'Masuk'}
                </button>
              </span>
              <span className="lg:hidden text-mu/70">© 2026 WarungPOS</span>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}