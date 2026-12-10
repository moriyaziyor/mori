import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BookCoverImageProps {
  coverUrl: string;
  title: string;
  author?: string;
  hideText?: boolean;
  className?: string;
}

export function BookCoverImage({
  coverUrl,
  title,
  author,
  hideText = false,
  className = '',
}: BookCoverImageProps) {
  const [failed, setFailed] = useState(false);

  if (coverUrl && !failed) {
    return (
      <img
        src={coverUrl}
        alt={hideText ? 'Kilitli kitap kapağı' : title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full relative overflow-hidden bg-gradient-to-br from-[#23101D] via-[#15131B] to-[#0D0D0F] flex flex-col justify-between p-4 select-none ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#DA1884]/20 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent"
      />
      <div className="relative z-10 flex items-center justify-between text-[11px] tracking-widest uppercase text-[#F06AB4]/80 font-display">
        <span>Mori</span>
        <BookOpen className="w-3.5 h-3.5 text-[#DA1884]" />
      </div>
      {!hideText && (
        <div className="relative z-10 mt-auto">
          <p className="font-display font-bold text-white text-base leading-snug line-clamp-2">
            {title}
          </p>
          {author && <p className="text-xs text-white/60 mt-1">{author}</p>}
        </div>
      )}
    </div>
  );
}
