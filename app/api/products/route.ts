import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isNonNegativeFiniteNumber, isValidProductImageUrl, isValidUUID } from '@/lib/security'

// GET: Ambil daftar produk (opsional ?barcode=xxx untuk cari 1 produk lewat scan)
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const barcode = searchParams.get('barcode')

    let query = supabase.from('products').select('*').eq('user_id', user.id)

    if (barcode) {
      const { data, error } = await query.eq('barcode', barcode).maybeSingle()
      if (error) throw error
      if (!data) return NextResponse.json({ error: 'Barcode tidak dikenali' }, { status: 404 })
      return NextResponse.json(data)
    }

    const { data, error } = await query.order('name')
    if (error) throw error
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST: Tambah produk baru
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    const unit = typeof body.unit === 'string' ? body.unit.trim().slice(0, 32) : 'pcs'
    const stock = Number(body.stock ?? 0)
    const price = Number(body.price ?? 0)
    const costPrice = body.cost_price !== undefined && body.cost_price !== '' ? Number(body.cost_price) : 0
    const barcode = body.barcode ? String(body.barcode).trim().slice(0, 64) : null
    const rawImage = body.image_url

    if (!name) {
      return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
    }
    if (!isNonNegativeFiniteNumber(stock) || !isNonNegativeFiniteNumber(price) || !isNonNegativeFiniteNumber(costPrice)) {
      return NextResponse.json({ error: 'Stok, harga jual, dan harga modal tidak boleh negatif' }, { status: 400 })
    }
    if (rawImage !== undefined && rawImage !== null && rawImage !== '' && !isValidProductImageUrl(rawImage)) {
      return NextResponse.json({ error: 'Format atau ukuran foto produk tidak valid' }, { status: 400 })
    }

    const insertPayload: Record<string, any> = {
      user_id: user.id,
      name,
      stock: Math.floor(stock),
      unit: unit || 'pcs',
      price,
      barcode,
      cost_price: costPrice,
    }
    if (rawImage) {
      insertPayload.image_url = String(rawImage).trim()
    }

    const { data, error } = await supabase
      .from('products')
      .insert([insertPayload])
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Barcode ini sudah dipakai produk lain' }, { status: 409 })
      }
      throw error
    }
    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE: Hapus produk
export async function DELETE(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!isValidUUID(id)) {
      return NextResponse.json({ error: 'ID produk tidak valid' }, { status: 400 })
    }

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}