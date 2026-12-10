import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Lock } from 'lucide-react';
import { Book, ReadingProgress } from '../types/mori';
import { useMori } from '../context/MoriContext';
import { BookCoverImage } from './BookCoverImage';

interface BookCardProps {
  book: Book;
  progress?: ReadingProgress;
  variant?: 'carousel' | 'grid';
}

export function BookCard({
  book,
  progress,
  variant = 'carousel',
}: BookCardProps) {
  const { authorReaderMode, openLockedBookModal } = useMori();

  const isLockedForViewer = book.isLocked && !authorReaderMode;
  const widthClass =
    variant === 'carousel'
      ? 'w-[162px] sm:w-[190px] md:w-[205px] shrink-0 snap-start'
      : 'w-full';

  const cardInner = (
    <>
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#121216]">
        <BookCoverImage
          coverUrl={book.coverUrl}
          title={book.title}
          author={book.author}
          className={`transition-transform duration-300 group-hover:scale-[1.03] ${
            isLockedForViewer ? 'brightness-[0.82]' : ''
          }`}
        />
        {book.isLocked && (
          <span
            title={
              authorReaderMode
                ? 'Kilitli kitap (Yazar Okuma Modu ile açık)'
                : 'Kilitli kitap'
            }
            className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-[#0D0D0F]/85 border border-[#DA1884]/55 flex items-center justify-center shadow-lg"
          >
            <Lock className="w-4 h-4 text-[#F06AB4]" />
          </span>
        )}
      </div>

      <div className="p-3.5 flex flex-col flex-1 justify-between">
        <div>
          <h3 className="font-display font-semibold text-white text-[15px] leading-snug line-clamp-1 group-hover:text-[#F06AB4] transition-colors">
            {book.title}
          </h3>
          <p className="text-xs text-white/55 mt-1 truncate">{book.author}</p>
        </div>

        <div className="mt-3">
          {progress && !isLockedForViewer ? (
            <>
              <div className="flex items-center gap-1.5 text-xs text-white/75">
                <BookOpen className="w-3.5 h-3.5 text-[#DA1884] shrink-0" />
                <span className="truncate">Okumaya devam et</span>
              </div>
              <div className="mt-2 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#DA1884] transition-all"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-white/75 tabular-nums">
              <BookOpen className="w-3.5 h-3.5 text-[#DA1884] shrink-0" />
              <span>{book.chapterCount} kat</span>
            </div>
          )}
        </div>
      </div>
    </>
  );

  if (isLockedForViewer) {
    return (
      <button
        type="button"
        onClick={openLockedBookModal}
        className={`${widthClass} group flex flex-col text-left rounded-[12px] bg-[#18181C] overflow-hidden border border-white/[0.06] hover:border-[#DA1884]/40 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DA1884]`}
      >
        {cardInner}
      </button>
    );
  }

  const targetHref = progress
    ? `/read/${book.id}/${progress.chapterId}`
    : `/book/${book.id}`;

  return (
    <Link
      to={targetHref}
      className={`${widthClass} group flex flex-col rounded-[12px] bg-[#18181C] overflow-hidden border border-white/[0.06] hover:border-[#DA1884]/40 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DA1884]`}
    >
      {cardInner}
    </Link>
  );
}
