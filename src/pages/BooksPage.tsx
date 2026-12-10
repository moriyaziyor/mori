import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useMori } from '../context/MoriContext';
import { BookCard } from '../components/BookCard';

const BOOKS_PER_PAGE = 6;

export function BooksPage() {
  const { books, authorReaderMode } = useMori();
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('Tümü');
  const [page, setPage] = useState(1);

  const visibleCatalog = useMemo(
    () => (authorReaderMode ? books : books.filter((b) => b.isPublished)),
    [authorReaderMode, books]
  );

  const genres = useMemo(() => {
    const set = new Set<string>();
    visibleCatalog.forEach((b) => {
      if (b.genre) set.add(b.genre);
    });
    return ['Tümü', ...Array.from(set)];
  }, [visibleCatalog]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return visibleCatalog.filter((b) => {
      const matchesGenre = selectedGenre === 'Tümü' || b.genre === selectedGenre;
      if (!matchesGenre) return false;
      if (!q) return true;
      // Do not leak locked book metadata in search for non-authors
      if (b.isLocked && !authorReaderMode) return false;
      return (
        b.title.toLocaleLowerCase('tr-TR').includes(q) ||
        b.author.toLocaleLowerCase('tr-TR').includes(q) ||
        b.genre.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [authorReaderMode, search, selectedGenre, visibleCatalog]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / BOOKS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedBooks = filtered.slice(
    (safePage - 1) * BOOKS_PER_PAGE,
    safePage * BOOKS_PER_PAGE
  );

  const handleGenreChange = (genre: string) => {
    setSelectedGenre(genre);
    setPage(1);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
            Tüm Kitaplar
          </h1>
          <p className="text-sm text-white/60 mt-1 tabular-nums">
            Toplam {filtered.length} hikâye listeleniyor
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Hikâye veya tür ara..."
            className="w-full min-h-[44px] rounded-[12px] bg-[#18181C] border border-white/10 focus:border-[#DA1884] focus:outline-none pl-10 pr-4 text-sm text-white placeholder:text-white/40"
          />
        </div>
      </div>

      {/* Genre filter buttons */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
        {genres.map((genre) => {
          const active = selectedGenre === genre;
          return (
            <button
              key={genre}
              type="button"
              onClick={() => handleGenreChange(genre)}
              className={`px-3.5 py-2 rounded-[12px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                active
                  ? 'bg-[#DA1884] text-white'
                  : 'bg-[#18181C] text-white/70 border border-white/[0.08] hover:text-white'
              }`}
            >
              {genre}
            </button>
          );
        })}
      </div>

      {paginatedBooks.length === 0 ? (
        <div className="rounded-[12px] bg-[#18181C] border border-white/[0.06] p-10 text-center">
          <p className="text-white/75 text-sm">Aradığınız kriterlere uygun kitap bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {paginatedBooks.map((book) => (
            <BookCard key={book.id} book={book} variant="grid" />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Sayfalama"
          className="mt-10 flex items-center justify-center gap-2"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[40px] px-3.5 rounded-[12px] bg-[#18181C] border border-white/10 text-xs font-medium text-white/80 hover:border-[#DA1884]/60 disabled:opacity-40 inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Önceki</span>
          </button>

          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setPage(num)}
              className={`w-10 h-10 rounded-[12px] text-xs font-semibold tabular-nums transition-colors ${
                num === safePage
                  ? 'bg-[#DA1884] text-white'
                  : 'bg-[#18181C] border border-white/10 text-white/75 hover:border-[#DA1884]/50'
              }`}
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[40px] px-3.5 rounded-[12px] bg-[#18181C] border border-white/10 text-xs font-medium text-white/80 hover:border-[#DA1884]/60 disabled:opacity-40 inline-flex items-center gap-1"
          >
            <span>Sonraki</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </main>
  );
}
