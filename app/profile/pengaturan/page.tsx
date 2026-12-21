'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import DashboardShell from '@/components/DashboardShell'
import { SettingsLayout, ToggleRow } from '@/components/profile/shared'
import {
  ArrowLeft, Sun, Moon, Monitor, ReceiptText, Bell, Download,
  Loader2, SlidersHorizontal, CheckCircle2, AlertCircle,
} from 'lucide-react'

type ThemeMode = 'system' | 'light' | 'dark'
type AccentColor = 'emerald' | 'blue' | 'orange' | 'indigo' | 'slate'

const ACCENT_OPTIONS: { id: AccentColor; label: string; hex: string }[] = [
  { id: 'emerald', label: 'Emerald', hex: '#059669' },
  { id: 'blue', label: 'Biru', hex: '#2563EB' },
  { id: 'orange', label: 'Oranye', hex: '#EA580C' },
  { id: 'indigo', label: 'Indigo', hex: '#4F46E5' },
  { id: 'slate', label: 'Arang', hex: '#18181B' },
]

export default function PengaturanPage() {
  const [theme, setTheme] = useState<ThemeMode>('system')
  const [accent, setAccent] = useState<AccentColor>('emerald')
  const [autoReceipt, setAutoReceipt] = useState(true)
  const [lowStockAlert, setLowStockAlert] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const savedTheme = (localStorage.getItem('warungpos_theme') as ThemeMode) || 'system'
    const savedAccent = (localStorage.getItem('warungpos_accent') as AccentColor) || 'emerald'
    setTheme(savedTheme)
    setAccent(savedAccent)
    setAutoReceipt(localStorage.getItem('warungpos_auto_receipt') !== 'false')
    setLowStockAlert(localStorage.getItem('warungpos_low_stock_alert') !== 'false')
  }, [])

  function applyTheme(next: ThemeMode) {
    setTheme(next)
    localStorage.setItem('warungpos_theme', next)
    if (next === 'system') {
      document.documentElement.removeAttribute('data-theme')
    } else {
      document.documentElement.setAttribute('data-theme', next)
    }
  }

  function applyAccent(next: AccentColor) {
    setAccent(next)
    localStorage.setItem('warungpos_accent', next)
    if (next === 'emerald') {
      document.documentElement.removeAttribute('data-accent')
    } else {
      document.documentElement.setAttribute('data-accent', next)
    }
  }

  function handleToggleReceipt(val: boolean) {
    setAutoReceipt(val)
    localStorage.setItem('warungpos_auto_receipt', String(val))
  }

  function handleToggleStock(val: boolean) {
    setLowStockAlert(val)
    localStorage.setItem('warungpos_low_stock_alert', String(val))
  }

  async function handleBackupExcel() {
    setExporting(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/transactions/export-excel')
      if (!res.ok) throw new Error('Gagal membuat file cadangan')
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const today = new Date().toISOString().split('T')[0]
      a.download = `Cadangan-WarungPOS-${today}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
      setFeedback({ type: 'success', text: 'File cadangan Excel berhasil diunduh.' })
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Gagal mengunduh cadangan data.' })
    } finally {
      setExporting(false)
    }
  }

  const themeOptions: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Terang', icon: Sun },
    { id: 'dark', label: 'Gelap', icon: Moon },
    { id: 'system', label: 'Otomatis', icon: Monitor },
  ]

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
          title="Pengaturan Sistem"
          subtitle="Sesuaikan tampilan aplikasi, perilaku kasir, dan cadangan data"
          tipTitle="Cadangkan Secara Berkala"
          tipIcon={<SlidersHorizontal className="w-4 h-4 text-br" />}
          tip="Anda dapat mengunduh seluruh riwayat transaksi ke format Excel kapan saja sebagai arsip pembukuan bulanan atau tahunan."
        >
          {/* Tema Tampilan & Warna Aksen */}
          <div className="pb-6 border-b border-ln space-y-5">
            <div>
              <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider mb-3">Tampilan Aplikasi</h2>
              <div className="grid grid-cols-3 gap-2.5">
                {themeOptions.map(({ id, label, icon: Icon }) => {
                  const active = theme === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyTheme(id)}
                      className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-3 rounded-xl border text-[13px] font-semibold transition-all ${
                        active
                          ? 'bg-so border-br text-br font-bold'
                          : 'bg-bg/50 border-ln text-mu hover:text-ink hover:bg-bg'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider mb-3">Warna Utama Web</h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {ACCENT_OPTIONS.map(({ id, label, hex }) => {
                  const active = accent === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyAccent(id)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-[12.5px] font-semibold transition-all ${
                        active
                          ? 'bg-so border-br text-br font-bold'
                          : 'bg-bg/50 border-ln text-ink hover:bg-bg'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Preferensi Operasional */}
          <div className="pb-6 border-b border-ln space-y-4">
            <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider">Preferensi Operasional</h2>
            <ToggleRow
              label="Tampilkan struk otomatis"
              description="Buka pratinjau struk langsung setelah transaksi kasir selesai"
              icon={<ReceiptText className="w-4 h-4" />}
              checked={autoReceipt}
              onChange={handleToggleReceipt}
            />
            <ToggleRow
              label="Notifikasi stok menipis"
              description="Tampilkan penanda jumlah barang dengan stok hampir habis"
              icon={<Bell className="w-4 h-4" />}
              checked={lowStockAlert}
              onChange={handleToggleStock}
            />
          </div>

          {/* Cadangan Data */}
          <div className="space-y-3">
            <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider">Cadangan Data</h2>
            <p className="text-[13px] text-mu leading-relaxed">
              Unduh seluruh catatan pemasukan dan pengeluaran Anda ke file Microsoft Excel (`.xlsx`).
            </p>
            {feedback && (
              <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-medium border ${
                feedback.type === 'success'
                  ? 'bg-so border-br/20 text-br'
                  : 'bg-rs border-rd/20 text-rd'
              }`}>
                {feedback.type === 'success'
                  ? <CheckCircle2 className="w-4 h-4 shrink-0" />
                  : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{feedback.text}</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleBackupExcel}
              disabled={exporting}
              className="inline-flex items-center justify-center gap-2 bg-br hover:bg-dk text-white rounded-xl px-4 py-2.5 text-[13.5px] font-semibold transition-colors disabled:opacity-50"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {exporting ? 'Menyiapkan File...' : 'Unduh Cadangan Excel'}
            </button>
          </div>
        </SettingsLayout>
      </div>
    </DashboardShell>
  )
}
