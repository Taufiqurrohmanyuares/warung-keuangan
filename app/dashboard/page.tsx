'use client'

import { useEffect, useState, useCallback } from 'react'
import DashboardShell from '@/components/DashboardShell'
import { 
  TrendingUp, Download, ChevronDown, Sparkles,
  AlertTriangle, BookOpenCheck, ShoppingCart, Loader2, RefreshCw, ArrowUpRight, ArrowDownLeft
} from 'lucide-react'
import { monthRangeStr } from '@/lib/date'
import DashboardCharts from './DashboardCharts'
import { createClient } from '@/lib/supabase/client'
import { LOW_STOCK_THRESHOLD } from '@/lib/supabase/constants'

type ChartPoint = { date: string; income: number; expense: number }

type DashboardData = {
  totalIncome: number
  totalExpense: number
  netProfit: number
  totalDebtRemaining: number
  recentTransactions: Array<{
    id: string
    type: 'income' | 'expense'
    amount: number
    occurred_at: string
    note: string | null
  }>
  month: string
  chartData?: ChartPoint[]
}

type LowStockItem = { id: string; name: string; stock: number; unit: string }

function formatRupiah(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n)
}

function formatDate(dateString: string) {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function getCurrentMonthValue() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function getMonthLabel(monthValue: string) {
  const [year, month] = monthValue.split('-').map(Number)
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(new Date(year, month - 1, 1))
}

export default function DashboardPage() {
  const supabase = createClient()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue())
  const [isExporting, setIsExporting] = useState(false)
  
  // State AI
  const [insight, setInsight] = useState<string | null>(null)
  const [insightLoading, setInsightLoading] = useState(false)
  const [insightError, setInsightError] = useState<string | null>(null)
  
  // State Stok Menipis
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([])

  const fetchDashboard = useCallback(async (month: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/dashboard?month=${month}`).then((r) => r.json())
      setData(res)
    } catch (err) {
      console.error("Gagal memuat dashboard", err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchLowStock = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: stockData } = await supabase
      .from('products')
      .select('id, name, stock, unit')
      .eq('user_id', user.id)
      .lte('stock', LOW_STOCK_THRESHOLD)
      .order('stock', { ascending: true })

    setLowStockItems(stockData || [])
  }, [supabase])

  async function generateInsight() {
    setInsightLoading(true)
    setInsightError(null)
    try {
      const res = await fetch(`/api/dashboard/insight?month=${selectedMonth}`)
      const result = await res.json()
      if (!res.ok) {
        setInsightError(result.error || 'Gagal membuat ringkasan')
        return
      }
      setInsight(result.narrative)
    } catch (err) {
      setInsightError('Terjadi kesalahan, coba lagi')
    } finally {
      setInsightLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard(selectedMonth)
    fetchLowStock()
    setInsight(null)
    setInsightError(null)
  }, [selectedMonth, fetchDashboard, fetchLowStock])

  async function handleDownloadReport() {
    setIsExporting(true)
    try {
      const [year, month] = selectedMonth.split('-').map(Number)
      const { from: fromDate, to: toDate } = monthRangeStr(year, month)
      const res = await fetch(`/api/transactions/export-excel?from=${fromDate}&to=${toDate}`)
      if (!res.ok) throw new Error('Gagal membuat laporan Excel')
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Laporan-Keuangan-${selectedMonth}.xlsx`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error("Error Export:", err)
      alert('Gagal mengunduh laporan, coba lagi')
    } finally {
      setIsExporting(false)
    }
  }

  const chartData = data?.chartData || []
  
  // Tanggal Hari Ini untuk Header
  const todayLabel = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

  return (
    <DashboardShell>
      <div className="w-full">
        {/* ===================== HEADER ===================== */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-mu mb-1">{todayLabel}</p>
            <h1 className="text-[24px] sm:text-[26px] font-extrabold tracking-tight text-ink m-0 leading-tight">Ringkasan Keuangan</h1>
          </div>
          <div className="flex items-center gap-2 pb-1 sm:pb-0">
            <button 
              onClick={handleDownloadReport}
              disabled={isExporting || loading}
              className="flex items-center gap-2 bg-card border border-ln rounded-lg px-3.5 h-9 font-semibold text-[13px] text-ink whitespace-nowrap hover:bg-so hover:text-br hover:border-br/40 transition-colors disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span className="hidden sm:inline">{isExporting ? 'Membuat...' : 'Unduh Excel'}</span>
            </button>
            <div className="relative">
               <input
                  type="month"
                  value={selectedMonth}
                  max={getCurrentMonthValue()}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <button className="flex items-center gap-2 bg-card border border-ln rounded-lg px-3.5 h-9 font-semibold text-[13px] text-ink whitespace-nowrap hover:bg-so hover:text-br hover:border-br/40 transition-colors">
                  {getMonthLabel(selectedMonth)} <ChevronDown className="w-4 h-4 text-mu" />
                </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
             <div className="md:col-span-2 h-48 bg-card border border-ln rounded-xl"></div>
             <div className="h-48 bg-card border border-ln rounded-xl"></div>
          </div>
        ) : (
          <>
            {/* ===================== ROW 1: KARTU UTAMA & PERINGATAN ===================== */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
              
              {/* Kartu Ledger Laba Bersih */}
              <div className="lg:col-span-2 bg-card border border-ln border-t-2 border-t-br rounded-xl overflow-hidden flex flex-col justify-between">
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-mu">
                      Laba Bersih · {getMonthLabel(selectedMonth)}
                    </span>
                    {data?.netProfit !== undefined && data.netProfit !== 0 && (
                      <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        data.netProfit > 0 ? 'bg-so text-br' : 'bg-rs text-rd'
                      }`}>
                        <TrendingUp className="w-3 h-3" />
                        {data.netProfit > 0 ? 'Surplus' : 'Defisit'}
                      </span>
                    )}
                  </div>
                  <div className="text-[32px] sm:text-[38px] font-bold tracking-tight text-ink font-mono tabular-nums leading-none">
                    {formatRupiah(data?.netProfit || 0)}
                  </div>
                </div>

                <div className="grid grid-cols-2 border-t border-ln divide-x divide-ln bg-bg/40">
                  <div className="px-5 py-3.5 sm:px-6">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-mu">
                      <span className="w-2 h-2 rounded-full bg-br inline-block" />
                      Pemasukan
                    </div>
                    <b className="text-[16px] sm:text-[18px] font-bold text-ink block font-mono tabular-nums mt-1">
                      {formatRupiah(data?.totalIncome || 0)}
                    </b>
                  </div>
                  <div className="px-5 py-3.5 sm:px-6">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-mu">
                      <span className="w-2 h-2 rounded-full bg-rd inline-block" />
                      Pengeluaran
                    </div>
                    <b className="text-[16px] sm:text-[18px] font-bold text-ink block font-mono tabular-nums mt-1">
                      {formatRupiah(data?.totalExpense || 0)}
                    </b>
                  </div>
                </div>
              </div>

              {/* Kartu Perlu Perhatian */}
              <div className="bg-card border border-ln rounded-xl p-5 flex flex-col">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-mu mb-3.5 shrink-0">Perlu Perhatian</h3>
                
                <div className="space-y-2.5 flex-1">
                  {lowStockItems.length > 0 && (
                    <div className="flex gap-3 items-start p-3 rounded-lg bg-rs border border-rd/15">
                      <AlertTriangle className="w-4 h-4 text-rd shrink-0 mt-0.5" />
                      <div className="text-[13px] text-ink leading-snug min-w-0">
                        <b className="block font-bold truncate">{lowStockItems.length} barang stok menipis</b>
                        <span className="text-mu text-[12px] block mt-0.5 truncate">
                          {lowStockItems.map(item => item.name).join(', ')}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className={`flex gap-3 items-start p-3 rounded-lg border ${
                    data?.totalDebtRemaining && data.totalDebtRemaining > 0
                      ? 'bg-am border-gd/20'
                      : 'bg-bg/60 border-ln'
                  }`}>
                    <BookOpenCheck className={`w-4 h-4 shrink-0 mt-0.5 ${
                      data?.totalDebtRemaining && data.totalDebtRemaining > 0 ? 'text-gd' : 'text-br'
                    }`} />
                    <div className="text-[13px] text-ink leading-snug min-w-0">
                      <b className="block font-bold">Piutang Kasbon</b>
                      <span className="text-mu text-[12px] block mt-0.5 truncate font-mono tabular-nums">
                        {data?.totalDebtRemaining && data.totalDebtRemaining > 0 
                          ? `Tunggakan ${formatRupiah(data.totalDebtRemaining)}` 
                          : 'Semua pelanggan lunas'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* ===================== RINGKASAN ANALISIS ===================== */}
            <div className="bg-card border border-ln border-l-[3px] border-l-br rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-so text-br flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              
              <div className="flex-1 text-[13.5px] text-mu m-0 leading-relaxed min-w-0">
                 {insightLoading ? (
                    <span className="flex items-center gap-2 text-ink font-medium"><Loader2 className="w-4 h-4 animate-spin text-br" /> Menyusun ringkasan laporan...</span>
                 ) : insightError ? (
                    <span className="text-rd font-medium">{insightError}</span>
                 ) : insight ? (
                    <span className="text-ink font-medium">{insight}</span>
                 ) : (
                   <>
                     <b className="text-ink font-bold">Catatan Analisis Bulanan</b>
                     <span className="block text-[12.5px] text-mu">Buat ringkasan singkat performa arus kas bulan ini secara otomatis.</span>
                   </>
                 )}
              </div>
              
              <button 
                onClick={generateInsight}
                disabled={insightLoading}
                className="bg-ink text-card font-semibold text-[13px] px-3.5 h-9 rounded-lg flex items-center gap-2 whitespace-nowrap hover:opacity-90 transition-opacity shrink-0 disabled:opacity-50"
              >
                {insight ? <RefreshCw className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />} 
                {insight ? 'Perbarui' : 'Buat Ringkasan'}
              </button>
            </div>

            {/* ===================== ROW 2: GRAFIK & AKTIVITAS ===================== */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              
              {/* Area Grafik */}
              <div className="lg:col-span-2 bg-card border border-ln rounded-xl p-5">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-mu m-0">Arus Kas · {getMonthLabel(selectedMonth)}</h3>
                </div>
                <div className="mt-2 -ml-3">
                   <DashboardCharts data={chartData} />
                </div>
              </div>

              {/* Aktivitas Terbaru */}
              <div className="bg-card border border-ln rounded-xl p-5 flex flex-col h-full max-h-[400px]">
                <div className="flex justify-between items-center mb-3 shrink-0">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-mu m-0">Aktivitas Terbaru</h3>
                  <a href="/transactions" className="text-br text-[12px] font-semibold hover:underline">Lihat semua</a>
                </div>

                <div className="flex-1 overflow-y-auto pr-1 divide-y divide-ln">
                  {data?.recentTransactions.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-mu text-sm py-8">
                      Belum ada aktivitas transaksi.
                    </div>
                  ) : (
                    data?.recentTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center gap-3 py-2.5">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          tx.type === 'income' ? 'bg-so text-br' : 'bg-rs text-rd'
                        }`}>
                          {tx.type === 'income' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <b className="block text-[13.5px] font-semibold text-ink truncate">
                            {tx.note || (tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran')}
                          </b>
                          <small className="block text-mu text-[11.5px] truncate mt-0.5">{formatDate(tx.occurred_at)}</small>
                        </div>
                        <span className={`font-mono font-bold text-[13px] tabular-nums shrink-0 ${tx.type === 'income' ? 'text-br' : 'text-rd'}`}>
                          {tx.type === 'income' ? '+' : '-'}{formatRupiah(tx.amount)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </>
        )}
      </div>
    </DashboardShell>
  )
}