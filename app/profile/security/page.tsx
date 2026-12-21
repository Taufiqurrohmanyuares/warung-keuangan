'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import DashboardShell from '@/components/DashboardShell'
import { createClient } from '@/lib/supabase/client'
import { ActionButton, SettingsLayout } from '@/components/profile/shared'
import {
  KeyRound, LogOut, ShieldCheck, Loader2, ArrowLeft,
  Smartphone, CheckCircle2, AlertCircle, Trash2,
} from 'lucide-react'

type EnrolledFactor = {
  id: string
  friendly_name?: string
  status: string
}

export default function SecurityPage() {
  const router = useRouter()
  const supabase = createClient()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // State 2FA (TOTP Authenticator)
  const [mfaLoading, setMfaLoading] = useState(true)
  const [verifiedFactor, setVerifiedFactor] = useState<EnrolledFactor | null>(null)
  const [enrollData, setEnrollData] = useState<{
    factorId: string
    qrCode: string
    secret: string
  } | null>(null)
  const [otpCode, setOtpCode] = useState('')
  const [mfaBusy, setMfaBusy] = useState(false)
  const [mfaStatus, setMfaStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function refreshMfaStatus() {
    setMfaLoading(true)
    try {
      const { data } = await supabase.auth.mfa.listFactors()
      const active = data?.totp?.find((f) => f.status === 'verified') || null
      setVerifiedFactor(active)
    } finally {
      setMfaLoading(false)
    }
  }

  useEffect(() => {
    refreshMfaStatus()
  }, [])

  async function handleStartEnroll() {
    setMfaBusy(true)
    setMfaStatus(null)
    try {
      // Hapus factor unverified lama jika ada agar tidak bentrok
      const { data: existing } = await supabase.auth.mfa.listFactors()
      for (const f of existing?.totp || []) {
        if (f.status !== 'verified') {
          await supabase.auth.mfa.unenroll({ factorId: f.id })
        }
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'WarungPOS Authenticator',
      })
      if (error) throw error

      setEnrollData({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      })
      setOtpCode('')
    } catch (err: any) {
      setMfaStatus({ type: 'error', text: err?.message || 'Gagal memulai aktivasi 2FA.' })
    } finally {
      setMfaBusy(false)
    }
  }

  async function handleVerifyEnroll(e: React.FormEvent) {
    e.preventDefault()
    if (!enrollData) return
    const clean = otpCode.replace(/\D/g, '')
    if (clean.length !== 6) {
      setMfaStatus({ type: 'error', text: 'Masukkan 6 digit kode dari aplikasi Authenticator.' })
      return
    }

    setMfaBusy(true)
    setMfaStatus(null)
    try {
      const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: enrollData.factorId,
      })
      if (chErr) throw chErr

      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: enrollData.factorId,
        challengeId: ch.id,
        code: clean,
      })
      if (verErr) throw verErr

      setEnrollData(null)
      setOtpCode('')
      setMfaStatus({ type: 'success', text: 'Verifikasi 2 Langkah (2FA) berhasil diaktifkan!' })
      await refreshMfaStatus()
    } catch (err: any) {
      setMfaStatus({ type: 'error', text: err?.message || 'Kode OTP salah. Coba lagi.' })
    } finally {
      setMfaBusy(false)
    }
  }

  async function handleDisableMfa() {
    if (!verifiedFactor) return
    if (!window.confirm('Nonaktifkan Verifikasi 2 Langkah (2FA) pada akun ini?')) return

    setMfaBusy(true)
    setMfaStatus(null)
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: verifiedFactor.id })
      if (error) throw error
      setMfaStatus({ type: 'success', text: 'Verifikasi 2 Langkah telah dinonaktifkan.' })
      await refreshMfaStatus()
    } catch (err: any) {
      setMfaStatus({ type: 'error', text: err?.message || 'Gagal menonaktifkan 2FA.' })
    } finally {
      setMfaBusy(false)
    }
  }

  async function handleLogout() {
    if (!window.confirm('Apakah Anda yakin ingin keluar dari aplikasi?')) return

    setIsLoggingOut(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      router.push('/login')
      router.refresh()
    } catch (error: any) {
      alert('Gagal keluar dari akun: ' + error.message)
      setIsLoggingOut(false)
    }
  }

  function handleChangePassword() {
    router.push('/forgot-password')
  }

  return (
    <DashboardShell>
      <div className="w-full pb-14 lg:pb-8">
        <div className="mb-5">
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 text-xs font-semibold text-mu hover:text-ink bg-card hover:bg-bg px-3.5 py-2 rounded-lg border border-ln transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Profil
          </Link>
        </div>

        <SettingsLayout
          title="Keamanan Akun"
          subtitle="Aktifkan verifikasi 2 langkah (2FA), kelola kata sandi, dan sesi perangkat"
          tipTitle="Perlindungan Berlapis"
          tipIcon={<ShieldCheck className="w-4 h-4 text-br" />}
          tip="Dengan Verifikasi 2 Langkah aktif, orang lain tetap tidak bisa masuk ke WarungPOS meskipun mengetahui email dan password Anda, karena sistem mewajibkan kode 6 digit dari HP Anda."
        >
          <div className="space-y-6">
            {/* Verifikasi 2 Langkah (2FA / Authenticator) */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider">
                  Verifikasi 2 Langkah (2FA)
                </h2>
                {!mfaLoading && (
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    verifiedFactor ? 'bg-so text-br' : 'bg-bg border border-ln text-mu'
                  }`}>
                    {verifiedFactor ? 'Aktif' : 'Belum Aktif'}
                  </span>
                )}
              </div>

              {mfaStatus && (
                <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-medium border mb-3 ${
                  mfaStatus.type === 'success'
                    ? 'bg-so border-br/20 text-br'
                    : 'bg-rs border-rd/20 text-rd'
                }`}>
                  {mfaStatus.type === 'success'
                    ? <CheckCircle2 className="w-4 h-4 shrink-0" />
                    : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{mfaStatus.text}</span>
                </div>
              )}

              {mfaLoading ? (
                <div className="h-16 rounded-xl bg-bg/60 border border-ln animate-pulse" />
              ) : verifiedFactor ? (
                <div className="p-4 rounded-xl bg-so/60 border border-br/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-card border border-br/20 text-br flex items-center justify-center shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-bold text-ink">Aplikasi Authenticator Terhubung</p>
                      <p className="text-[12px] text-mu">Setiap login akan meminta kode OTP 6 digit.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDisableMfa}
                    disabled={mfaBusy}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-card border border-rd/25 text-rd hover:bg-rs text-[12px] font-semibold transition-colors disabled:opacity-50 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Nonaktifkan
                  </button>
                </div>
              ) : enrollData ? (
                <form onSubmit={handleVerifyEnroll} className="p-4 rounded-xl bg-bg/60 border border-ln space-y-4">
                  <p className="text-[13px] text-ink font-medium">
                    1. Pindai QR code berikut menggunakan <b>Google Authenticator</b> atau <b>Authy</b>:
                  </p>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="bg-white p-2.5 rounded-xl border border-ln shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={enrollData.qrCode} alt="QR Code 2FA" className="w-36 h-36" />
                    </div>
                    <div className="space-y-2 text-[12px] text-mu min-w-0 w-full">
                      <p>Atau masukkan kode rahasia secara manual:</p>
                      <code className="block px-3 py-2 rounded-lg bg-card border border-ln font-mono text-[12px] text-ink break-all select-all">
                        {enrollData.secret}
                      </code>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-ink mb-1.5">
                      2. Masukkan 6 digit kode dari aplikasi untuk mengaktifkan:
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="000000"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="flex-1 h-10 px-3.5 bg-card border border-ln rounded-xl font-mono text-[16px] font-bold tracking-[0.25em] text-ink outline-none focus:border-br"
                        required
                      />
                      <button
                        type="submit"
                        disabled={mfaBusy || otpCode.length !== 6}
                        className="h-10 px-4 bg-br hover:bg-dk text-white rounded-xl text-[13px] font-semibold transition-colors disabled:opacity-50"
                      >
                        {mfaBusy ? 'Memverifikasi...' : 'Aktifkan 2FA'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnrollData(null)}
                        className="h-10 px-3 bg-card border border-ln text-mu hover:text-ink rounded-xl text-[13px] font-semibold"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-bg/50 border border-ln flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-so text-br flex items-center justify-center shrink-0 mt-0.5">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-bold text-ink">Lindungi login dengan Google Authenticator</p>
                      <p className="text-[12px] text-mu mt-0.5">Mencegah akses tidak sah meski password bocor.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartEnroll}
                    disabled={mfaBusy}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-br hover:bg-dk text-white text-[13px] font-semibold transition-colors disabled:opacity-50 shrink-0"
                  >
                    {mfaBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Aktifkan 2FA
                  </button>
                </div>
              )}
            </div>

            {/* Akses & Kata Sandi */}
            <div className="pt-5 border-t border-ln">
              <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider mb-3">Akses &amp; Kata Sandi</h2>
              <ActionButton
                icon={<KeyRound className="w-4 h-4 text-mu" />}
                label="Ubah Kata Sandi"
                onClick={handleChangePassword}
              />
            </div>

            {/* Sesi Perangkat */}
            <div className="pt-5 border-t border-ln">
              <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider mb-3">Sesi Perangkat</h2>
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center justify-center gap-2 bg-rs hover:bg-rd text-rd hover:text-white border border-rd/20 rounded-xl py-3 text-[13.5px] font-semibold transition-colors disabled:opacity-50"
              >
                {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                {isLoggingOut ? 'Sedang Keluar...' : 'Keluar dari Akun Ini'}
              </button>
            </div>
          </div>
        </SettingsLayout>
      </div>
    </DashboardShell>
  )
}
