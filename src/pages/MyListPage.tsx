import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMori } from '../context/MoriContext';
import { BookCard } from '../components/BookCard';

const PAGE_SIZE = 6;

export function MyListPage() {
  const { books, myListIds, authorReaderMode } = useMori();
  const [page, setPage] = useState(1);

  const listBooks = useMemo(() => {
    const visible = authorReaderMode ? books : books.filter((b) => b.isPublished);
    return myListIds
      .map((id) => visible.find((b) => b.id === id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));
  }, [authorReaderMode, books, myListIds]);

  const totalPages = Math.max(1, Math.ceil(listBooks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const shown = listBooks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14">
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">Listem</h1>
        <p className="text-sm text-white/60 mt-1">
          Kaydettiğiniz hikâyeler burada saklanır.
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-[12px] bg-[#18181C] border border-white/[0.06] p-10 text-center">
          <Bookmark className="w-8 h-8 text-[#DA1884] mx-auto mb-3" />
          <p className="text-white font-medium">Listenizde henüz hikâye yok.</p>
          <p className="text-sm text-white/60 mt-1">
            Beğendiğiniz hikâyeleri listenize ekleyerek buradan hızlıca ulaşabilirsiniz.
          </p>
          <Link
            to="/books"
            className="mt-5 inline-flex items-center justify-center rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white transition-colors"
          >
            Kitapları Keşfet
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {shown.map((book) => (
              <BookCard key={book.id} book={book} variant="grid" />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[40px] px-3.5 rounded-[12px] bg-[#18181C] border border-white/10 text-xs font-medium text-white/80 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Önceki</span>
              </button>
              <span className="text-xs text-white/70 px-3 tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[40px] px-3.5 rounded-[12px] bg-[#18181C] border border-white/10 text-xs font-medium text-white/80 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <span>Sonraki</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
