import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isNonNegativeFiniteNumber, isValidProductImageUrl, isValidUUID } from '@/lib/security'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    if (!isValidUUID(id)) {
      return NextResponse.json({ error: 'ID produk tidak valid' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { stock, barcode, cost_price, price, name, unit, image_url } = body

    const updates: Record<string, any> = {}
    if (stock !== undefined) {
      if (!isNonNegativeFiniteNumber(stock)) {
        return NextResponse.json({ error: 'Stok tidak boleh negatif' }, { status: 400 })
      }
      updates.stock = Math.floor(Number(stock))
    }
    if (barcode !== undefined) {
      updates.barcode = barcode ? String(barcode).trim().slice(0, 64) : null
    }
    if (cost_price !== undefined) {
      if (!isNonNegativeFiniteNumber(cost_price)) {
        return NextResponse.json({ error: 'Harga modal tidak valid' }, { status: 400 })
      }
      updates.cost_price = Number(cost_price)
    }
    if (price !== undefined) {
      if (!isNonNegativeFiniteNumber(price)) {
        return NextResponse.json({ error: 'Harga jual tidak valid' }, { status: 400 })
      }
      updates.price = Number(price)
    }
    if (name !== undefined) {
      const cleanName = String(name).trim().slice(0, 120)
      if (!cleanName) return NextResponse.json({ error: 'Nama produk wajib diisi' }, { status: 400 })
      updates.name = cleanName
    }
    if (unit !== undefined) {
      const cleanUnit = String(unit).trim().slice(0, 32)
      if (!cleanUnit) return NextResponse.json({ error: 'Satuan produk wajib diisi' }, { status: 400 })
      updates.unit = cleanUnit
    }
    if (image_url !== undefined) {
      if (image_url === null || image_url === '') {
        updates.image_url = null
      } else if (!isValidProductImageUrl(image_url)) {
        return NextResponse.json({ error: 'Format atau ukuran foto produk tidak valid' }, { status: 400 })
      } else {
        updates.image_url = String(image_url).trim()
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Tidak ada data yang diperbarui' }, { status: 400 })
    }

    const { error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Barcode ini sudah dipakai produk lain' }, { status: 409 })
      }
      throw error
    }
    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Update product error:', error)
    return NextResponse.json({ error: 'Gagal memperbarui produk' }, { status: 500 })
  }
}