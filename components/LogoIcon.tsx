/**
 * Komponen Logo universal untuk menampilkan gambar logo secara utuh
 */
export default function LogoIcon({ className = 'w-9' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-warungpos.png?v=3"
        alt="Logo WarungPOS"
        className="w-full h-full object-contain"
      />
    </span>
  )
}