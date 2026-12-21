'use client'

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

type ChartPoint = { date: string; income: number; expense: number }

const rupiah = (v: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v)

const compact = (v: number) =>
  v >= 1_000_000 ? `${+(v / 1_000_000).toFixed(1)}jt` : v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v)

export default function DashboardCharts({ data }: { data: ChartPoint[] }) {
  const hasValue = data.some((d) => d.income > 0 || d.expense > 0)

  if (data.length === 0 || !hasValue) {
    return (
      <div className="flex flex-col items-center justify-center h-[260px] bg-bg rounded-xl border border-dashed border-ln">
        <p className="text-sm text-mu">Belum ada transaksi untuk ditampilkan</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--br)" stopOpacity={0.18} />
                <stop offset="95%" stopColor="var(--br)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--rd)" stopOpacity={0.14} />
                <stop offset="95%" stopColor="var(--rd)" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ln)" />

            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: 'var(--mu)' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(d: string) => String(Number(d.slice(8)))}
              minTickGap={14}
              dy={8}
            />
            <YAxis
              width={46}
              tick={{ fontSize: 11, fill: 'var(--mu)' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => compact(Number(v))}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--card)',
                borderRadius: '10px',
                border: '1px solid var(--ln)',
                color: 'var(--ink)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                fontSize: '12px',
              }}
              labelFormatter={(d) =>
                new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long' }).format(new Date(String(d)))
              }
              formatter={(v) => rupiah(Number(v))}
            />

            <Area type="monotone" dataKey="income" name="Pemasukan" stroke="var(--br)" strokeWidth={2} fill="url(#colorIncome)" />
            <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="var(--rd)" strokeWidth={2} fill="url(#colorExpense)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="flex gap-4 text-xs text-mu mt-3">
        <span className="flex items-center gap-1.5"><b className="w-2.5 h-2.5 rounded-sm bg-br inline-block" />Pemasukan</span>
        <span className="flex items-center gap-1.5"><b className="w-2.5 h-2.5 rounded-sm bg-rd inline-block" />Pengeluaran</span>
        <span className="ml-auto">Tanggal</span>
      </div>
    </div>
  )
}