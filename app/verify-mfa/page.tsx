'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import LogoIcon from '@/components/LogoIcon'
import { ShieldCheck, Loader2, LogOut } from 'lucide-react'

export default function VerifyMfaPage() {
  const router = useRouter()
  const supabase = createClient()

  const [factorId, setFactorId] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadFactors() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.replace('/login')
        return
      }

      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (aalData?.currentLevel === 'aal2') {
        router.replace('/dashboard')
        return
      }

      const { data: factorsData, error: factorsErr } = await supabase.auth.mfa.listFactors()
      if (factorsErr) {
        setError('Gagal memuat status verifikasi 2 langkah.')
        setLoading(false)
        return
      }

      const verifiedTotp = factorsData.totp.find((f) => f.status === 'verified')
      if (!verifiedTotp) {
        router.replace('/dashboard')
        return
      }

      setFactorId(verifiedTotp.id)
      setLoading(false)
    }

    loadFactors()
  }, [router, supabase])

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    if (!factorId) return
    const cleanCode = code.replace(/\D/g, '')
    if (cleanCode.length !== 6) {
      setError('Masukkan 6 digit kode dari aplikasi Authenticator Anda.')
      return
    }

    setVerifying(true)
    setError('')

    try {
      const { data: challengeData, error: challengeErr } = await supabase.auth.mfa.challenge({
        factorId,
      })
      if (challengeErr) throw challengeErr

      const { error: verifyErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: cleanCode,
      })
      if (verifyErr) throw verifyErr

      router.replace('/dashboard')
      router.refresh()
    } catch (err: any) {
      setError(err?.message || 'Kode verifikasi salah atau sudah kedaluwarsa.')
      setVerifying(false)
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.replace('/login')
    router.refresh()
  }

  return (
    <div className="min-h-[100dvh] w-full bg-bg flex flex-col px-4 py-6 overflow-y-auto font-sans">
      <div className="w-full max-w-[400px] m-auto">
        <div className="bg-card border border-ln rounded-2xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_36px_rgba(15,23,42,0.06)] space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-ln">
            <LogoIcon className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="text-[17px] font-extrabold text-ink leading-tight">Verifikasi 2 Langkah</h1>
              <p className="text-[12px] text-mu mt-0.5">Keamanan tambahan akun WarungPOS</p>
            </div>
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center text-mu gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-br" />
              Memeriksa sesi keamanan...
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-so/70 border border-br/15 text-[12.5px] text-ink">
                <ShieldCheck className="w-4 h-4 text-br shrink-0 mt-0.5" />
                <span>
                  Buka aplikasi <b>Google Authenticator</b> atau <b>Authy</b> Anda, lalu masukkan 6 digit kode yang tampil.
                </span>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-ink mb-1.5">
                  Kode Verifikasi (6 digit)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full h-12 px-4 bg-card border border-ln rounded-xl text-center font-mono text-[22px] font-bold tracking-[0.35em] text-ink outline-none focus:border-br focus:ring-2 focus:ring-br/15 transition-all"
                  autoFocus
                  required
                />
              </div>

              {error && (
                <div className="px-3 py-2.5 bg-rs border border-rd/20 rounded-xl text-[12.5px] font-medium text-rd">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={verifying || code.length !== 6}
                className="w-full h-10 bg-br hover:bg-dk text-white rounded-xl text-[13.5px] font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
                {verifying ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 text-[12.5px] font-semibold text-mu hover:text-rd transition-colors pt-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            Batalkan &amp; keluar akun
          </button>
        </div>
      </div>
    </div>
  )
}
