import React from 'react';
import { Lock } from 'lucide-react';
import { useMori } from '../context/MoriContext';

export function LockedBookModal() {
  const { lockedBookModalOpen, closeLockedBookModal } = useMori();

  if (!lockedBookModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={closeLockedBookModal}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-[12px] bg-[#18181C] border border-white/10 p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-full bg-[#DA1884]/15 border border-[#DA1884]/40 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-5 h-5 text-[#F06AB4]" />
        </div>
        <h3 className="font-display font-bold text-lg text-white">Bu kitap kilitlidir.</h3>
        <p className="text-sm text-white/65 mt-2">
          Bu hikâye şu anda yalnızca yazar erişimine açıktır.
        </p>
        <button
          type="button"
          onClick={closeLockedBookModal}
          className="mt-5 w-full min-h-[44px] rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] text-white font-semibold text-sm transition-colors"
        >
          Tamam
        </button>
      </div>
    </div>
  );
}
