'use client'

const TONES = [
  'bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
  'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
  'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
  'bg-rose-50 text-rose-700 border-rose-200/70 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
  'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  'bg-teal-50 text-teal-700 border-teal-200/70 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60',
]

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'PR'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

function getToneIndex(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0
  }
  return Math.abs(hash) % TONES.length
}

export default function ProductAvatar({
  name,
  imageUrl,
  size = 'md',
  className = '',
}: {
  name: string
  imageUrl?: string | null
  size?: 'sm' | 'md' | 'lg' | 'card'
  className?: string
}) {
  const isCard = size === 'card'
  const sizeClass = isCard
    ? 'w-full h-32 sm:h-36 rounded-xl text-[28px]'
    : size === 'sm'
    ? 'w-10 h-10 rounded-lg text-[12px]'
    : size === 'lg'
    ? 'w-14 h-14 rounded-xl text-[16px]'
    : 'w-11 h-11 rounded-xl text-[13px]'

  if (imageUrl) {
    return (
      <div className={`relative overflow-hidden border border-ln/80 bg-bg shrink-0 ${sizeClass} ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          className="w-full h-full object-cover"
        />
      </div>
    )
  }

  const tone = TONES[getToneIndex(name)]
  return (
    <div
      className={`border flex items-center justify-center font-extrabold tracking-tight select-none shrink-0 ${sizeClass} ${tone} ${className}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  )
}
