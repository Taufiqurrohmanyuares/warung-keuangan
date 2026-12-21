'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import DashboardShell from '@/components/DashboardShell'
import { createClient } from '@/lib/supabase/client'
import {
  Store, ReceiptText, BookUser, Wallet, Mail, CalendarDays,
  Settings, ShieldCheck, Info, ArrowUpRight, Pencil,
} from 'lucide-react'

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n)
}

const MENU_CARDS = [
  {
    href: '/profile/warung',
    title: 'Informasi Warung',
    description: 'Atur nama warung, pemilik, nomor HP, alamat, dan jam operasional untuk struk & laporan.',
    icon: Store,
    tone: 'bg-so text-br',
  },
  {
    href: '/profile/pengaturan',
    title: 'Pengaturan Sistem',
    description: 'Pilih tema terang/gelap, preferensi kasir, dan unduh cadangan data transaksi.',
    icon: Settings,
    tone: 'bg-so text-br',
  },
  {
    href: '/profile/security',
    title: 'Keamanan Akun',
    description: 'Ubah kata sandi akun dan kelola sesi keluar dari perangkat ini.',
    icon: ShieldCheck,
    tone: 'bg-rs text-rd',
  },
  {
    href: '/profile/tentang',
    title: 'Tentang & Bantuan',
    description: 'Informasi versi WarungPOS, panduan singkat, dan kontak dukungan.',
    icon: Info,
    tone: 'bg-bg text-ink border border-ln',
  },
]

export default function ProfileHubPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [joinedAt, setJoinedAt] = useState('')
  const [namaToko, setNamaToko] = useState('')
  const [namaPemilik, setNamaPemilik] = useState('')
  const [stats, setStats] = useState({ totalTx: 0, totalDebts: 0, incomeThisMonth: 0 })

  useEffect(() => {
    async function loadData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { setLoading(false); return }

        setEmail(user.email || '')
        setJoinedAt(user.created_at || '')

        const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        if (profile) {
          setNamaToko(profile.nama_toko || '')
          setNamaPemilik(profile.full_name || '')
        }

        const firstDayOfMonth = new Date()
        firstDayOfMonth.setDate(1)
        const firstDayStr = firstDayOfMonth.toISOString().split('T')[0]

        const [{ count: txCount }, { count: debtCount }, { data: incomeRows }] = await Promise.all([
          supabase.from('transactions').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
          supabase.from('debts').select('*', { count: 'exact', head: true }).eq('user_id', user.id).neq('status', 'paid'),
          supabase.from('transactions').select('amount').eq('user_id', user.id).eq('type', 'income').gte('occurred_at', firstDayStr),
        ])

        setStats({
          totalTx: txCount || 0,
          totalDebts: debtCount || 0,
          incomeThisMonth: (incomeRows || []).reduce((s, r: any) => s + Number(r.amount || 0), 0),
        })
      } catch (error) {
        console.error('Gagal memuat profil:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const formattedJoinDate = joinedAt
    ? new Date(joinedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
    : '-'

  const initial = (namaToko || namaPemilik || email || 'W').charAt(0).toUpperCase()

  return (
    <DashboardShell>
      <div className="w-full pb-14 lg:pb-8 space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-mu mb-1">Akun &amp; Preferensi</p>
            <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-tight text-ink m-0 leading-tight">
              Profil &amp; Akun
            </h1>
          </div>
          <Link
            href="/profile/warung"
            className="inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-lg bg-card border border-ln text-[13px] font-semibold text-ink hover:border-br/40 hover:text-br hover:bg-so/50 transition-colors self-start sm:self-auto"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit Info Warung
          </Link>
        </div>

        {/* Kartu Identitas + Ringkasan Statistik */}
        {loading ? (
          <div className="animate-pulse bg-card border border-ln rounded-2xl h-52 w-full" />
        ) : (
          <div className="bg-card border border-ln rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
              <div className="w-16 h-16 rounded-2xl bg-so border border-br/20 text-br flex items-center justify-center font-extrabold text-[26px] shrink-0">
                {initial}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[19px] font-extrabold text-ink tracking-tight truncate">
                    {namaToko || 'Nama Warung Belum Diatur'}
                  </h2>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-so text-br text-[11px] font-bold">
                    Aktif
                  </span>
                </div>
                <p className="text-[13.5px] font-medium text-mu">
                  {namaPemilik || 'Pemilik Warung'}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[12px] text-mu">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-br" />
                    {email || '-'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-br" />
                    Bergabung {formattedJoinDate}
                  </span>
                </div>
              </div>
            </div>

            {/* Bar Statistik Terintegrasi */}
            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-ln divide-y sm:divide-y-0 sm:divide-x divide-ln bg-bg/50">
              <div className="px-5 py-4 flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-card border border-ln text-br flex items-center justify-center shrink-0">
                  <ReceiptText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mu">Total Transaksi</p>
                  <p className="text-[16px] font-bold text-ink font-mono tabular-nums mt-0.5">
                    {stats.totalTx} <span className="font-sans text-[12px] font-medium text-mu">catatan</span>
                  </p>
                </div>
              </div>

              <div className="px-5 py-4 flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-card border border-ln text-gd flex items-center justify-center shrink-0">
                  <BookUser className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mu">Kasbon Aktif</p>
                  <p className="text-[16px] font-bold text-ink font-mono tabular-nums mt-0.5">
                    {stats.totalDebts} <span className="font-sans text-[12px] font-medium text-mu">orang</span>
                  </p>
                </div>
              </div>

              <div className="px-5 py-4 flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-card border border-ln text-br flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mu">Pemasukan Bulan Ini</p>
                  <p className="text-[16px] font-bold text-br font-mono tabular-nums truncate mt-0.5">
                    {formatRupiah(stats.incomeThisMonth)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Grid Menu Pengaturan 2x2 */}
        <div>
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-mu mb-3">
            Kelola Akun &amp; Sistem
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {MENU_CARDS.map(({ href, title, description, icon: Icon, tone }) => (
              <Link
                key={href}
                href={href}
                className="group bg-card border border-ln rounded-xl p-5 flex items-start gap-4 hover:border-br/40 hover:shadow-[0_4px_16px_rgba(15,23,42,0.04)] transition-all"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[14.5px] font-bold text-ink group-hover:text-br transition-colors">
                      {title}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-mu/50 group-hover:text-br group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-[12.5px] text-mu leading-relaxed mt-1">
                    {description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

      </div>
    </DashboardShell>
  )
}