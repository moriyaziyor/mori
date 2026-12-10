import React, { useState } from 'react';
import { X } from 'lucide-react';

type LegalDocKey = 'privacy' | 'terms' | 'copyright' | null;

const LEGAL_DOCS: Record<Exclude<LegalDocKey, null>, { title: string; body: string }> = {
  privacy: {
    title: 'Gizlilik Politikası',
    body: 'Mori platformunda okuma listeniz ve okuma ilerlemeniz tarayıcınızda yerel olarak saklanır. Anonim soru bölümüne gönderilen mesajlarda herhangi bir kişisel kimlik bilgisi talep edilmez ve paylaşılmaz.',
  },
  terms: {
    title: 'Kullanım Koşulları',
    body: 'Mori’de yayınlanan tüm hikâyeler kişisel okuma amaçlıdır. Kilitli katlara ve dijital PDF sürümlerine Shopier mağazası üzerinden erişebilirsiniz. İçeriklerin izinsiz kopyalanması veya dağıtılması yasaktır.',
  },
  copyright: {
    title: 'Telif Hakkı Bildirimi',
    body: '© 2026 Mori. Bu platformda yer alan tüm özgün metinler, karakterler, kurgu evrenleri ve görsel düzenlemeler Mori’ye aittir. Tüm hakları saklıdır.',
  },
};

export function Footer() {
  const [activeDoc, setActiveDoc] = useState<LegalDocKey>(null);

  return (
    <>
      <footer className="mt-16 border-t border-white/[0.06] bg-[#0D0D0F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <p>© 2026 Mori. Tüm hakları saklıdır.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => setActiveDoc('privacy')}
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              Gizlilik Politikası
            </button>
            <button
              type="button"
              onClick={() => setActiveDoc('terms')}
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              Kullanım Koşulları
            </button>
            <button
              type="button"
              onClick={() => setActiveDoc('copyright')}
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              Telif Hakkı
            </button>
          </div>
        </div>
      </footer>

      {activeDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveDoc(null)}
        >
          <div
            className="w-full max-w-md rounded-[12px] bg-[#18181C] border border-white/10 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-3">
              <h3 className="font-display font-bold text-lg text-white">
                {LEGAL_DOCS[activeDoc].title}
              </h3>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="Kapat"
                className="w-9 h-9 rounded-[12px] bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-white/75 leading-relaxed">{LEGAL_DOCS[activeDoc].body}</p>
          </div>
        </div>
      )}
    </>
  );
}
