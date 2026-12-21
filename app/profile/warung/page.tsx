'use client'

import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import DashboardShell from '@/components/DashboardShell'
import { createClient } from '@/lib/supabase/client'
import { Field, TextAreaField, SettingsLayout } from '@/components/profile/shared'
import { Store, User, Phone, Clock, MapPin, StickyNote, Save, Info, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react'

export default function WarungSettingsPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [namaToko, setNamaToko] = useState('')
  const [namaPemilik, setNamaPemilik] = useState('')
  const [noHp, setNoHp] = useState('')
  const [alamat, setAlamat] = useState('')
  const [jamOperasional, setJamOperasional] = useState('')
  const [catatan, setCatatan] = useState('')

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (profile) {
        setNamaToko(profile.nama_toko || '')
        setNamaPemilik(profile.full_name || '')
        setNoHp(profile.no_hp || '')
        setAlamat(profile.alamat || '')
        setJamOperasional(profile.jam_operasional || '')
        setCatatan(profile.catatan || '')
      }
      setLoading(false)
    }
    load()
  }, [])

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setStatus(null)
    if (!namaToko.trim()) {
      setStatus({ type: 'error', text: 'Nama warung wajib diisi.' })
      return
    }

    startTransition(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: namaPemilik.trim(),
        nama_toko: namaToko.trim(),
        no_hp: noHp.trim(),
        alamat: alamat.trim(),
        jam_operasional: jamOperasional.trim(),
        catatan: catatan.trim(),
        updated_at: new Date().toISOString(),
      })
      if (error) {
        setStatus({ type: 'error', text: 'Gagal menyimpan: ' + error.message })
      } else {
        localStorage.setItem('warung_shop_name', namaToko.trim())
        setStatus({ type: 'success', text: 'Informasi warung berhasil disimpan.' })
      }
    })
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

        {loading ? (
          <div className="animate-pulse bg-card h-96 rounded-xl w-full border border-ln" />
        ) : (
          <form onSubmit={handleSave}>
            <SettingsLayout
              title="Informasi Warung"
              subtitle="Data ini tampil pada struk transaksi dan laporan keuangan Anda"
              tipTitle="Kenapa Mengisi Data Ini?"
              tipIcon={<Info className="w-4 h-4 text-br" />}
              tip="Identitas warung digunakan di struk kasir dan dokumen laporan yang Anda unduh. Pastikan nama warung selalu akurat."
              footer={
                <div className="space-y-3">
                  {status && (
                    <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-medium border ${
                      status.type === 'success'
                        ? 'bg-so border-br/20 text-br'
                        : 'bg-rs border-rd/20 text-rd'
                    }`}>
                      {status.type === 'success'
                        ? <CheckCircle2 className="w-4 h-4 shrink-0" />
                        : <AlertCircle className="w-4 h-4 shrink-0" />}
                      <span>{status.text}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={isPending}
                    className="w-full sm:w-auto sm:min-w-[200px] flex items-center justify-center gap-2 bg-br hover:bg-dk text-white rounded-xl px-5 py-2.5 text-[13.5px] font-semibold transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Nama Warung (Wajib)"
                  icon={<Store className="h-4 w-4" />}
                  value={namaToko}
                  onChange={(e) => setNamaToko(e.target.value)}
                  placeholder="Contoh: Warung Berkah"
                />
                <Field
                  label="Nama Pemilik"
                  icon={<User className="h-4 w-4" />}
                  value={namaPemilik}
                  onChange={(e) => setNamaPemilik(e.target.value)}
                  placeholder="Nama lengkap Anda"
                />
                <Field
                  label="Nomor HP / WhatsApp"
                  icon={<Phone className="h-4 w-4" />}
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                />
                <Field
                  label="Jam Operasional"
                  icon={<Clock className="h-4 w-4" />}
                  value={jamOperasional}
                  onChange={(e) => setJamOperasional(e.target.value)}
                  placeholder="07.00 - 21.00"
                />
              </div>

              <Field
                label="Alamat Warung"
                icon={<MapPin className="h-4 w-4" />}
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Jl. Contoh No. 1, Kecamatan..."
              />
              <TextAreaField
                label="Catatan Warung (Opsional)"
                icon={<StickyNote className="h-4 w-4" />}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Hari libur nasional tutup, menerima pesanan grosir, dll"
              />
            </SettingsLayout>
          </form>
        )}
      </div>
    </DashboardShell>
  )
}