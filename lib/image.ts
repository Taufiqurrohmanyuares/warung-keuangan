/**
 * Kompres gambar produk di sisi browser menjadi thumbnail kotak 320x320 JPEG (~15-30 KB)
 * agar ringan, cepat dimuat di halaman Kasir/Stok, dan hemat penyimpanan database.
 */
export async function compressProductImage(file: File, maxSize = 320, quality = 0.75): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, atau WebP).')
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Ukuran gambar terlalu besar (maksimal 10 MB).')
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('Format gambar tidak didukung browser.'))
    el.src = dataUrl
  })

  // Center-crop ke bentuk persegi agar thumbnail seragam
  const srcSize = Math.min(img.width, img.height)
  const sx = Math.floor((img.width - srcSize) / 2)
  const sy = Math.floor((img.height - srcSize) / 2)
  const targetSize = Math.min(maxSize, srcSize)

  const canvas = document.createElement('canvas')
  canvas.width = targetSize
  canvas.height = targetSize
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Browser tidak mendukung kompresi gambar.')

  // Latar putih untuk PNG transparan agar rapi saat dikonversi ke JPEG
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, targetSize, targetSize)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, targetSize, targetSize)

  const compressed = canvas.toDataURL('image/jpeg', quality)
  if (compressed.length > 180_000) {
    return canvas.toDataURL('image/jpeg', 0.55)
  }
  return compressed
}
