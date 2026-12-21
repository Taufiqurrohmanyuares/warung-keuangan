import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { checkRateLimit, isNonNegativeFiniteNumber, isPositiveFiniteNumber, isValidUUID } from '@/lib/security'

type CartItem = { product_id: string | null; name: string; qty: number; price: number }

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const rl = checkRateLimit(`kasir:${user.id}`, 30, 60_000)
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Terlalu banyak transaksi dalam waktu singkat. Coba lagi dalam ${rl.retryAfterSec} detik.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      )
    }

    const body = await request.json()
    const rawItems = body.items
    const paymentMethod: string = body.payment_method || 'cash'
    const paidAmountRaw = body.paid_amount

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return NextResponse.json({ error: 'Keranjang kosong' }, { status: 400 })
    }

    if (rawItems.length > 100) {
      return NextResponse.json({ error: 'Maksimal 100 item per transaksi' }, { status: 400 })
    }

    if (!['cash', 'qris'].includes(paymentMethod)) {
      return NextResponse.json({ error: 'Metode bayar tidak valid' }, { status: 400 })
    }

    const items: CartItem[] = []
    for (const raw of rawItems) {
      const qty = Number(raw?.qty)
      const price = Number(raw?.price)
      const name = typeof raw?.name === 'string' ? raw.name.trim().slice(0, 120) : ''
      const productId = raw?.product_id ?? null

      if (!name || !Number.isInteger(qty) || qty < 1 || qty > 10_000) {
        return NextResponse.json({ error: 'Jumlah barang tidak valid' }, { status: 400 })
      }
      if (!isNonNegativeFiniteNumber(price) || price > 1_000_000_000) {
        return NextResponse.json({ error: 'Harga barang tidak valid' }, { status: 400 })
      }
      if (productId !== null && !isValidUUID(productId)) {
        return NextResponse.json({ error: 'ID produk tidak valid' }, { status: 400 })
      }

      items.push({ product_id: productId, name, qty, price })
    }

    const total = items.reduce((sum, i) => sum + i.qty * i.price, 0)
    if (!isPositiveFiniteNumber(total)) {
      return NextResponse.json({ error: 'Total belanja harus lebih dari 0' }, { status: 400 })
    }

    const note = items.map((i) => `${i.name} x${i.qty}`).join(', ').slice(0, 500)
    const paidAmount = paymentMethod === 'cash' ? Number(paidAmountRaw) : total

    if (paymentMethod === 'cash' && (!isPositiveFiniteNumber(paidAmount) || paidAmount < total)) {
      return NextResponse.json({ error: 'Uang diterima kurang dari total belanja' }, { status: 400 })
    }

    const { data, error } = await supabase.rpc('checkout_kasir', {
      p_user_id: user.id,
      p_items: items.map((i) => ({ product_id: i.product_id, qty: i.qty, name: i.name, price: i.price })),
      p_total: total,
      p_note: note,
      p_payment_method: paymentMethod,
      p_paid_amount: paidAmount,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      transaction_id: data,
      payment_method: paymentMethod,
      paid_amount: paidAmount,
      change_amount: paidAmount - total,
    })
  } catch (error: any) {
    console.error('Checkout error:', error)
    return NextResponse.json({ error: 'Terjadi kesalahan pada server saat checkout' }, { status: 500 })
  }
}