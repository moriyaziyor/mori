import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ExternalLink, LayoutGrid, Lock, Plus, ShoppingBag } from 'lucide-react';
import { useMori } from '../context/MoriContext';
import { DEFAULT_SHOPIER_URL } from '../firebase';
import { BookCoverImage } from '../components/BookCoverImage';
import { HorizontalBookRow } from '../components/HorizontalBookRow';
import { AnonymousQuestionSection } from '../components/AnonymousQuestionSection';

export function HomePage() {
  const {
    books,
    loading,
    authorReaderMode,
    progressMap,
    toggleMyList,
    isInMyList,
    openLockedBookModal,
  } = useMori();
  const navigate = useNavigate();

  const visibleCatalog = authorReaderMode
    ? books
    : books.filter((b) => b.isPublished);

  const featuredBook =
    visibleCatalog.find((b) => b.isFeatured) || visibleCatalog[0] || null;

  const popularBooks = [...visibleCatalog]
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  const newBooks = [...visibleCatalog]
    .sort((a, b) => {
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
      return b.createdAtMs - a.createdAtMs;
    })
    .slice(0, 6);

  const continueBooks = visibleCatalog
    .filter((b) => Boolean(progressMap[b.id]))
    .sort((a, b) => (progressMap[b.id]?.updatedAt || 0) - (progressMap[a.id]?.updatedAt || 0))
    .slice(0, 6);

  const handleFeaturedRead = () => {
    if (!featuredBook) return;
    if (featuredBook.isLocked && !authorReaderMode) {
      openLockedBookModal();
      return;
    }
    const prog = progressMap[featuredBook.id];
    if (prog) {
      navigate(`/read/${featuredBook.id}/${prog.chapterId}`);
    } else {
      navigate(`/book/${featuredBook.id}`);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-12">
      {/* Featured Story Hero */}
      {featuredBook ? (
        <section className="relative overflow-hidden rounded-[12px] bg-[#18181C] border border-white/[0.08] min-h-[380px] sm:min-h-[450px] flex items-end">
          <div className="absolute inset-0">
            <BookCoverImage
              coverUrl={featuredBook.coverUrl}
              title={featuredBook.title}
              hideText={featuredBook.isLocked && !authorReaderMode}
              className="object-cover object-center opacity-50 sm:opacity-55 scale-[1.01]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0F] via-[#0D0D0F]/75 to-[#0D0D0F]/30" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0D0D0F]/95 via-[#0D0D0F]/65 to-transparent" />
          </div>

          <div className="relative z-10 p-6 sm:p-10 max-w-2xl w-full">
            <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#F06AB4]">
              Öne çıkan hikâye
            </p>

            {featuredBook.isLocked && !authorReaderMode ? (
              <div className="mt-4">
                <div className="inline-flex items-center gap-2 rounded-[12px] bg-[#0D0D0F]/80 border border-white/10 px-4 py-2 text-sm font-medium text-white/85">
                  <Lock className="w-4 h-4 text-[#F06AB4]" />
                  <span>Bu kitap kilitlidir.</span>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={openLockedBookModal}
                    className="inline-flex items-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-6 py-3 min-h-[44px] text-sm font-semibold text-white transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Kilitli</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white tracking-tight text-balance mt-2">
                  {featuredBook.title}
                </h1>
                <p className="text-sm text-white/75 mt-2 tabular-nums">
                  {featuredBook.author} · {featuredBook.chapterCount} kat
                </p>
                <p className="text-sm sm:text-[15px] text-white/80 leading-relaxed mt-3 line-clamp-3">
                  {featuredBook.synopsis}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleFeaturedRead}
                    className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-6 py-3 min-h-[44px] text-sm font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <span>Hemen Oku</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMyList(featuredBook.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#24242C]/90 hover:bg-[#2D2D37] border border-white/10 px-5 py-3 min-h-[44px] text-sm font-medium text-white transition-colors whitespace-nowrap"
                  >
                    {isInMyList(featuredBook.id) ? (
                      <>
                        <Check className="w-4 h-4 text-[#F06AB4]" />
                        <span>Listemde</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Listem</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      ) : loading ? (
        <div className="h-[380px] rounded-[12px] bg-[#18181C] animate-pulse" />
      ) : null}

      {/* Horizontal Book Rows (max 6 books per row) */}
      <HorizontalBookRow title="Popüler Olanlar" books={popularBooks} />

      <HorizontalBookRow title="Yeniler" books={newBooks} />

      <HorizontalBookRow
        title="Okumaya Devam Et"
        books={continueBooks}
        progressMap={progressMap}
        emptyMessage="Henüz okumaya başladığınız bir kitap yok. Bir hikâyeye başladığınızda kaldığınız kat burada görünür."
      />

      {/* Radiant Left-Aligned Shopier CTA before Anonymous Q&A */}
      <div className="mt-10 flex justify-start">
        <a
          href={DEFAULT_SHOPIER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shopier-glow-btn inline-flex items-center justify-center gap-2.5 rounded-[12px] border border-[#F06AB4]/60 px-6 py-3.5 min-h-[48px] text-sm font-bold text-white transition-transform hover:-translate-y-0.5 whitespace-nowrap"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Shopier'den Dijital PDF Satın Al</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>

      {/* Anonymous Q&A */}
      <AnonymousQuestionSection />

      {/* Show All Books CTA (left-aligned) */}
      <div className="mt-8 flex justify-start">
        <Link
          to="/books"
          className="inline-flex items-center justify-center gap-2.5 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-7 py-3.5 min-h-[48px] text-sm font-semibold text-white shadow-lg shadow-[#DA1884]/25 transition-colors whitespace-nowrap"
        >
          <LayoutGrid className="w-4 h-4" />
          <span>Tüm Kitapları Göster</span>
        </Link>
      </div>
    </main>
  );
}
