'use client'

import Link from 'next/link'
import DashboardShell from '@/components/DashboardShell'
import { ActionButton, SettingsLayout } from '@/components/profile/shared'
import { HelpCircle, MessageCircle, Mail, Send, Heart, ArrowLeft } from 'lucide-react'

export default function TentangPage() {
  
  // FITUR NYATA: Buka Email
  function handleEmail(subject: string) {
    window.location.href = `mailto:taufiqyuarez@gmail.com?subject=${encodeURIComponent(subject)}`
  }

  // FITUR NYATA: Buka Panduan / FAQ (Bisa diganti dengan link Google Docs/Notion nanti)
  function handleOpenDocs() {
    alert('Saat ini panduan sedang dalam proses penulisan. Silakan hubungi developer untuk bantuan langsung.')
  }

  return (
    <DashboardShell>
      <div className="w-full">
        
        <div className="mb-5">
          <Link href="/profile" className="inline-flex items-center gap-2 text-xs font-semibold text-mu hover:text-ink bg-card hover:bg-bg px-3.5 py-2 rounded-lg border border-ln transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Profil
          </Link>
        </div>

        <SettingsLayout
          title="Tentang & Bantuan"
          subtitle="Informasi aplikasi dan pusat bantuan"
          tipTitle="Terima Kasih!"
          tipIcon={<Heart className="w-4 h-4 text-rd" />}
          tip="Aplikasi ini dirancang khusus untuk membantu pemilik warung dan UMKM mendigitalisasi pencatatan keuangan menjadi lebih rapi dan efisien."
        >
          <div className="pb-6 border-b border-ln mb-6">
            <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider mb-3.5">Bantuan</h2>
            <div className="space-y-2.5">
              <ActionButton icon={<HelpCircle className="w-4 h-4 text-mu" />} label="Panduan Penggunaan" onClick={handleOpenDocs} />
              <ActionButton icon={<MessageCircle className="w-4 h-4 text-mu" />} label="FAQ (Tanya Jawab)" onClick={handleOpenDocs} />
              <ActionButton icon={<Mail className="w-4 h-4 text-mu" />} label="Hubungi Developer" onClick={() => handleEmail('Pertanyaan seputar WarungPOS')} />
              <ActionButton icon={<Send className="w-4 h-4 text-mu" />} label="Kirim Masukan & Saran" onClick={() => handleEmail('Saran Fitur WarungPOS')} />
            </div>
          </div>

          <div>
            <h2 className="text-[11px] font-bold text-mu uppercase tracking-wider mb-3.5">Tentang Aplikasi</h2>
            <div className="divide-y divide-ln border border-ln rounded-lg overflow-hidden text-sm">
              <div className="flex items-center justify-between px-4 py-3 bg-card">
                <span className="text-mu font-medium">Nama Aplikasi</span>
                <span className="font-bold text-ink">WarungPOS</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3 bg-card">
                <span className="text-mu font-medium">Versi Rilis</span>
                <span className="font-mono text-xs font-bold text-br bg-so px-2.5 py-1 rounded-md">v1.0.0</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3 bg-card">
                <span className="text-mu font-medium">Developer</span>
                <span className="font-bold text-ink">Taufiqurrohman Yuares</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3 bg-card">
                <span className="text-mu font-medium">Update Terakhir</span>
                <span className="font-bold text-ink">Juli 2026</span>
              </div>
            </div>
          </div>
        </SettingsLayout>
      </div>
    </DashboardShell>
  )
}