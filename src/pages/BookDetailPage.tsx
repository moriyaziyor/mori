import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Check,
  ExternalLink,
  Eye,
  Lock,
  Plus,
} from 'lucide-react';
import { useMori } from '../context/MoriContext';
import { Chapter } from '../types/mori';
import { BookCoverImage } from '../components/BookCoverImage';

const KATS_PER_PAGE = 12;

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    books,
    authorReaderMode,
    progressMap,
    fetchBookChapters,
    toggleMyList,
    isInMyList,
    incrementBookView,
  } = useMori();

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loadingChapters, setLoadingChapters] = useState(true);
  const [lockedGateChapter, setLockedGateChapter] = useState<Chapter | null>(null);
  const [katPage, setKatPage] = useState(1);

  const book = books.find((b) => b.id === id) || null;

  useEffect(() => {
    if (!book) return;
    if (book.isLocked && !authorReaderMode) return;
    void incrementBookView(book.id);
    let cancelled = false;
    setLoadingChapters(true);
    fetchBookChapters(book.id)
      .then((list) => {
        if (cancelled) return;
        const filtered = authorReaderMode ? list : list.filter((c) => c.isPublished);
        setChapters(filtered);
      })
      .finally(() => {
        if (!cancelled) setLoadingChapters(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authorReaderMode, book, fetchBookChapters, incrementBookView]);

  if (!book || (!book.isPublished && !authorReaderMode)) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="rounded-[12px] bg-[#18181C] border border-white/10 p-8">
          <h1 className="font-display font-bold text-xl text-white">Kitap bulunamadı</h1>
          <p className="text-sm text-white/60 mt-2">
            Aradığınız hikâye kaldırılmış veya henüz yayınlanmamış olabilir.
          </p>
          <Link
            to="/books"
            className="mt-5 inline-flex items-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Tüm Kitaplara Dön
          </Link>
        </div>
      </main>
    );
  }

  // Non-author access to a locked book is strictly blocked
  if (book.isLocked && !authorReaderMode) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="rounded-[12px] bg-[#18181C] border border-white/10 p-8">
          <div className="w-14 h-14 rounded-full bg-[#DA1884]/15 border border-[#DA1884]/40 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6 text-[#F06AB4]" />
          </div>
          <h1 className="font-display font-bold text-2xl text-white">Bu kitap kilitlidir.</h1>
          <p className="text-sm text-white/65 mt-2">
            Bu kitap şu anda okuyuculara kapalıdır.
          </p>
          <Link
            to="/books"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-6 py-3 min-h-[44px] text-sm font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kitaplara Dön</span>
          </Link>
        </div>
      </main>
    );
  }

  const savedProgress = progressMap[book.id];
  const firstReadableChapter =
    chapters.find((c) => !c.isLocked || authorReaderMode) || chapters[0] || null;
  const startChapter =
    (savedProgress && chapters.find((c) => c.id === savedProgress.chapterId)) ||
    firstReadableChapter;

  const rawPrintedUrl = (book.printedUrl || '').trim();
  const printedHref = /^https?:\/\//i.test(rawPrintedUrl) ? rawPrintedUrl : '';

  const totalKatPages = Math.max(1, Math.ceil(chapters.length / KATS_PER_PAGE));
  const safeKatPage = Math.min(katPage, totalKatPages);
  const shownChapters = chapters.slice(
    (safeKatPage - 1) * KATS_PER_PAGE,
    safeKatPage * KATS_PER_PAGE
  );

  const handleOpenChapter = (ch: Chapter) => {
    if (ch.isLocked && !authorReaderMode) {
      setLockedGateChapter(ch);
      return;
    }
    navigate(`/read/${book.id}/${ch.id}`);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-16">
      <Link
        to="/books"
        className="inline-flex items-center gap-2 text-xs font-medium text-white/65 hover:text-white transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Tüm Kitaplar</span>
      </Link>

      {/* Book Hero Card */}
      <section className="rounded-[12px] bg-[#18181C] border border-white/[0.07] p-5 sm:p-8 flex flex-col md:flex-row gap-6 sm:gap-8">
        <div className="w-44 sm:w-56 shrink-0 mx-auto md:mx-0">
          <div className="aspect-[3/4] rounded-[12px] overflow-hidden bg-[#121216] border border-white/10 shadow-xl">
            <BookCoverImage
              coverUrl={book.coverUrl}
              title={book.title}
              author={book.author}
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#F06AB4] font-medium">
              <span>{book.genre}</span>
              {book.isLocked && authorReaderMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Kilitli (Yazar Erişimi)</span>
                </>
              )}
              {!book.isPublished && authorReaderMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Taslak</span>
                </>
              )}
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight mt-2">
              {book.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-white/65 mt-2.5 tabular-nums">
              <span>{book.author}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#DA1884]" />
                {chapters.length || book.chapterCount} kat
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#DA1884]" />
                {book.views.toLocaleString('tr-TR')} görüntülenme
              </span>
            </div>

            <p className="text-sm sm:text-[15px] text-white/80 leading-relaxed mt-4">
              {book.synopsis}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {startChapter && (
              <button
                type="button"
                onClick={() => handleOpenChapter(startChapter)}
                className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-6 py-3 min-h-[44px] text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>
                  {savedProgress ? `${savedProgress.chapterOrder}. Kattan Devam Et` : 'Hemen Oku'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => toggleMyList(book.id)}
              className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#24242C] hover:bg-[#2D2D37] border border-white/10 px-5 py-3 min-h-[44px] text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              {isInMyList(book.id) ? (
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
        </div>
      </section>

      {/* Printed Edition Purchase Button above Chapters (Katlar) */}
      {printedHref && (
        <section className="mt-6 rounded-[12px] bg-[#18181C] border border-white/[0.08] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              Basılı Kitap Sürümü
            </h2>
            <p className="text-xs sm:text-sm text-white/65 mt-1">
              Bu hikâyeyi basılı kitap olarak kütüphanenize ekleyebilirsiniz.
            </p>
          </div>
          <a
            href={printedHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-5 py-3 min-h-[44px] text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <BookMarked className="w-4 h-4" />
            <span>Basılı Olarak Satın Al</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </section>
      )}

      {/* Chapters (Katlar) List */}
      <section className="mt-8 rounded-[12px] bg-[#18181C] border border-white/[0.06] p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="font-display font-bold text-xl text-white">Katlar</h2>
          <span className="text-xs text-white/50 tabular-nums">{chapters.length} kat</span>
        </div>

        {loadingChapters ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-[12px] bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : chapters.length === 0 ? (
          <p className="text-sm text-white/60 py-4">Henüz yayınlanmış kat bulunmuyor.</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {shownChapters.map((ch) => {
              const isLockedForReader = ch.isLocked && !authorReaderMode;
              const isCurrent = savedProgress?.chapterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleOpenChapter(ch)}
                  className="w-full py-4 px-3 -mx-3 rounded-[12px] hover:bg-white/[0.03] flex items-center justify-between gap-4 text-left transition-colors min-h-[56px]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="text-xs font-bold text-[#F06AB4] tabular-nums shrink-0 w-14">
                      {ch.order}. Kat
                    </span>
                    <span className="font-medium text-sm sm:text-[15px] text-white truncate">
                      {ch.title}
                    </span>
                    {!ch.isPublished && authorReaderMode && (
                      <span className="text-[11px] text-white/50 shrink-0">(Taslak)</span>
                    )}
                    {isCurrent && (
                      <span className="text-[11px] text-[#F06AB4] shrink-0">Kaldığın kat</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isLockedForReader ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F06AB4]">
                        <Lock className="w-3.5 h-3.5 text-[#DA1884]" />
                        <span>Kilitli</span>
                      </span>
                    ) : ch.isLocked && authorReaderMode ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
                        <Lock className="w-3.5 h-3.5 text-[#F06AB4]" />
                        <span>Yazar Açık</span>
                      </span>
                    ) : (
                      <ArrowRight className="w-4 h-4 text-white/40" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {totalKatPages > 1 && (
          <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={safeKatPage <= 1}
              onClick={() => setKatPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-[12px] bg-[#0D0D0F] border border-white/10 text-xs text-white/80 disabled:opacity-40"
            >
              Önceki
            </button>
            <span className="text-xs text-white/60 px-2 tabular-nums">
              {safeKatPage} / {totalKatPages}
            </span>
            <button
              type="button"
              disabled={safeKatPage >= totalKatPages}
              onClick={() => setKatPage((p) => Math.min(totalKatPages, p + 1))}
              className="px-3 py-1.5 rounded-[12px] bg-[#0D0D0F] border border-white/10 text-xs text-white/80 disabled:opacity-40"
            >
              Sonraki
            </button>
          </div>
        )}
      </section>

      {/* Locked Chapter Modal */}
      {lockedGateChapter && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLockedGateChapter(null)}
        >
          <div
            className="w-full max-w-md rounded-[12px] bg-[#18181C] border border-white/10 p-6 sm:p-7 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-[#DA1884]/15 border border-[#DA1884]/40 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-5 h-5 text-[#F06AB4]" />
            </div>
            <p className="text-xs font-semibold text-[#F06AB4]">
              {lockedGateChapter.order}. Kat · Kilitli
            </p>
            <h3 className="font-display font-bold text-xl text-white mt-1">
              {lockedGateChapter.title}
            </h3>
            <p className="text-sm text-white/65 mt-2 leading-relaxed">
              Bu kat şu anda okuyuculara kapalıdır.
            </p>
            <button
              type="button"
              onClick={() => setLockedGateChapter(null)}
              className="mt-5 w-full min-h-[44px] rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] text-white font-semibold text-sm transition-colors"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
