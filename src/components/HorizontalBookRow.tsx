import React, { useRef } from 'react';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { Book, ReadingProgress } from '../types/mori';
import { BookCard } from './BookCard';

interface HorizontalBookRowProps {
  title: string;
  books: Book[];
  progressMap?: Record<string, ReadingProgress>;
  emptyMessage?: string;
}

export function HorizontalBookRow({
  title,
  books,
  progressMap,
  emptyMessage,
}: HorizontalBookRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (books.length === 0 && !emptyMessage) return null;

  const visibleBooks = books.slice(0, 6);

  const scrollByAmount = (dir: -1 | 1) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 420, behavior: 'smooth' });
  };

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight">
          {title}
        </h2>
        {visibleBooks.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label={`${title} sola kaydır`}
              className="w-8 h-8 rounded-[12px] bg-[#18181C] border border-white/10 hover:border-[#DA1884]/50 flex items-center justify-center text-white/75 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label={`${title} sağa kaydır`}
              className="w-8 h-8 rounded-[12px] bg-[#18181C] border border-white/10 hover:border-[#DA1884]/50 flex items-center justify-center text-white/75 hover:text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {visibleBooks.length === 0 && emptyMessage ? (
        <div className="rounded-[12px] bg-[#18181C] border border-white/[0.06] px-5 py-6 flex items-center gap-3.5 text-sm text-white/65">
          <BookOpen className="w-5 h-5 text-[#DA1884] shrink-0" />
          <span>{emptyMessage}</span>
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
        >
          {visibleBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              progress={progressMap ? progressMap[book.id] : undefined}
              variant="carousel"
            />
          ))}
        </div>
      )}
    </section>
  );
}
