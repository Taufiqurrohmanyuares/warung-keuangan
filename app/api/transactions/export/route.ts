import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { checkRateLimit, escapeCsvCell } from '@/lib/security'
import { todayWIB } from '@/lib/date'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const rl = checkRateLimit(`export-csv:${user.id}`, 10, 60_000)
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Terlalu banyak permintaan ekspor. Coba lagi dalam ${rl.retryAfterSec} detik.` },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    )
  }

  const { data, error } = await supabase
    .from('transactions')
    .select('id, type, amount, note, occurred_at, categories(name)')
    .eq('user_id', user.id)
    .eq('is_voided', false)
    .order('occurred_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: 'Gagal mengambil data transaksi' }, { status: 500 })
  }

  let csv = 'Tanggal,Tipe,Kategori,Nominal,Catatan\n'

  data?.forEach((row) => {
    const date = escapeCsvCell(row.occurred_at)
    const type = row.type === 'income' ? 'Pemasukan' : 'Pengeluaran'
    const category = escapeCsvCell((row.categories as any)?.name || '-')
    const amount = Number(row.amount) || 0
    const note = escapeCsvCell(row.note || '-')

    csv += `${date},${type},${category},${amount},${note}\n`
  })

  const today = todayWIB()
  const headers = new Headers()
  headers.set('Content-Type', 'text/csv; charset=utf-8')
  headers.set('Content-Disposition', `attachment; filename="riwayat-transaksi-${today}.csv"`)
  headers.set('Cache-Control', 'no-store')

  return new NextResponse(csv, { status: 200, headers })
}