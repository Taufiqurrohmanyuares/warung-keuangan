/**
 * Utilitas keamanan terpusat untuk WarungPOS:
 * - Rate limiter sliding-window (anti spam / brute-force / quota drain)
 * - Validasi input ketat (UUID, tanggal, angka finansial)
 * - Sanitasi formula CSV/Excel (anti Spreadsheet Formula Injection)
 */

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/

export function isValidUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value)
}

export function isValidDateStr(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function isValidMonthStr(value: unknown): value is string {
  return typeof value === 'string' && MONTH_REGEX.test(value)
}

export function isPositiveFiniteNumber(value: unknown): value is number {
  const n = Number(value)
  return Number.isFinite(n) && n > 0
}

export function isNonNegativeFiniteNumber(value: unknown): value is number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0
}

/**
 * Mencegah Spreadsheet Formula Injection (=, +, -, @, tab, CR) pada ekspor CSV & Excel.
 */
export function sanitizeSpreadsheetCell(value: unknown): string {
  const str = String(value ?? '').trim()
  if (!str) return '-'
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`
  }
  return str
}

export function escapeCsvCell(value: unknown): string {
  const safe = sanitizeSpreadsheetCell(value)
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

// ======================================================
// In-memory sliding-window rate limiter per user / IP
// ======================================================
type Bucket = { timestamps: number[] }
const buckets = new Map<string, Bucket>()
let lastCleanup = Date.now()

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()

  // Bersihkan bucket kadaluarsa setiap 5 menit agar memori tetap ringan
  if (now - lastCleanup > 5 * 60_000) {
    for (const [k, b] of buckets.entries()) {
      if (b.timestamps.length === 0 || now - b.timestamps[b.timestamps.length - 1] > 15 * 60_000) {
        buckets.delete(k)
      }
    }
    lastCleanup = now
  }

  const bucket = buckets.get(key) ?? { timestamps: [] }
  const cutoff = now - windowMs
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff)

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0]
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    buckets.set(key, bucket)
    return { allowed: false, retryAfterSec }
  }

  bucket.timestamps.push(now)
  buckets.set(key, bucket)
  return { allowed: true, retryAfterSec: 0 }
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return headers.get('x-real-ip')?.trim() || 'unknown'
}

/**
 * Cek apakah email diizinkan masuk berdasarkan env ALLOWED_LOGIN_EMAILS (opsional).
 * Format env: ALLOWED_LOGIN_EMAILS=owner@gmail.com,kasir@gmail.com
 * Jika env kosong/tidak diatur, semua email terverifikasi diizinkan.
 */
export function isEmailAllowed(email: string | null | undefined): boolean {
  const raw = process.env.ALLOWED_LOGIN_EMAILS?.trim()
  if (!raw) return true
  if (!email) return false
  const allowed = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  if (allowed.length === 0) return true
  return allowed.includes(email.trim().toLowerCase())
}

export function isPublicSignupAllowed(): boolean {
  const raw = process.env.ALLOW_PUBLIC_SIGNUP?.trim().toLowerCase()
  if (!raw) return true
  return raw !== 'false' && raw !== '0'
}

export function validateStrongPassword(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password minimal 8 karakter.'
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return 'Password harus mengandung kombinasi huruf dan angka.'
  }
  return null
}

/**
 * Validasi URL atau data URL gambar produk (maks ~200 KB base64) untuk mencegah XSS & payload besar.
 */
export function isValidProductImageUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > 220_000) return false
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return true
  if (/^https:\/\/[^\s]+$/i.test(trimmed) && trimmed.length <= 2048) return true
  return false
}
