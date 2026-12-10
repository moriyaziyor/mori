import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Lock,
  Type,
} from 'lucide-react';
import { useMori } from '../context/MoriContext';
import { Chapter, ReaderFontSize } from '../types/mori';
import { renderSafeRichNodes } from '../utils/sanitizeHtml';

const FONT_SIZE_CLASS: Record<ReaderFontSize, string> = {
  small: 'text-[15px]',
  medium: 'text-[17px] sm:text-[18px]',
  large: 'text-[20px] sm:text-[21px]',
};

export function ReaderPage() {
  const { bookId, chapterId } = useParams<{ bookId: string; chapterId: string }>();
  const navigate = useNavigate();
  const {
    books,
    authorReaderMode,
    readerSettings,
    updateReaderSettings,
    fetchBookChapters,
    recordReadingProgress,
    incrementBookView,
  } = useMori();

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);

  const book = books.find((b) => b.id === bookId) || null;

  useEffect(() => {
    if (!book) return;
    if (book.isLocked && !authorReaderMode) return;
    void incrementBookView(book.id);
    let cancelled = false;
    setLoading(true);
    fetchBookChapters(book.id)
      .then((list) => {
        if (cancelled) return;
        const visible = authorReaderMode ? list : list.filter((c) => c.isPublished);
        setChapters(visible);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authorReaderMode, book, fetchBookChapters, incrementBookView]);

  const currentIdx = chapters.findIndex((c) => c.id === chapterId);
  const chapter = currentIdx >= 0 ? chapters[currentIdx] : null;
  const prevChapter = currentIdx > 0 ? chapters[currentIdx - 1] : null;
  const nextChapter =
    currentIdx >= 0 && currentIdx < chapters.length - 1 ? chapters[currentIdx + 1] : null;

  useEffect(() => {
    if (!book || !chapter) return;
    if (book.isLocked && !authorReaderMode) return;
    if (chapter.isLocked && !authorReaderMode) return;
    recordReadingProgress(book, chapter, chapters.length);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [authorReaderMode, book, chapter, chapters.length, recordReadingProgress]);

  if (!book || (!book.isPublished && !authorReaderMode)) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="rounded-[12px] bg-[#18181C] border border-white/10 p-8">
          <h1 className="font-display font-bold text-xl text-white">Kitap bulunamadı</h1>
          <Link
            to="/books"
            className="mt-5 inline-flex items-center gap-2 rounded-[12px] bg-[#DA1884] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Tüm Kitaplar
          </Link>
        </div>
      </main>
    );
  }

  // Block direct reader access for locked books if user is not author
  if (book.isLocked && !authorReaderMode) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="rounded-[12px] bg-[#18181C] border border-white/10 p-8">
          <div className="w-14 h-14 rounded-full bg-[#DA1884]/15 border border-[#DA1884]/40 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6 text-[#F06AB4]" />
          </div>
          <h1 className="font-display font-bold text-2xl text-white">Bu kitap kilitlidir.</h1>
          <p className="text-sm text-white/65 mt-2">
            Kilitli kitapların okuma ekranına erişim kapalıdır.
          </p>
          <Link
            to="/books"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-6 py-3 min-h-[44px] text-sm font-semibold text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kitaplara Dön</span>
          </Link>
        </div>
      </main>
    );
  }

  const isChapterLockedForViewer = Boolean(chapter?.isLocked && !authorReaderMode);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-20">
      {/* Reader Controls Bar */}
      <div className="rounded-[12px] bg-[#18181C] border border-white/[0.07] p-3.5 sm:p-4 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/book/${book.id}`}
            className="w-9 h-9 rounded-[12px] bg-[#0D0D0F] border border-white/10 hover:border-[#DA1884]/50 flex items-center justify-center text-white/80 shrink-0"
            aria-label="Kitap detayına dön"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs text-white/55 truncate">{book.title}</p>
            <p className="text-sm font-semibold text-white truncate tabular-nums">
              {chapter ? `${chapter.order}. Kat — ${chapter.title}` : 'Yükleniyor...'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {authorReaderMode && (
            <span className="inline-flex items-center gap-1 rounded-[12px] bg-[#DA1884]/15 border border-[#DA1884]/40 px-2.5 py-1.5 text-[11px] font-semibold text-[#F06AB4]">
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>Yazar Okuma Modu</span>
            </span>
          )}

          {/* Font size */}
          <div className="flex items-center rounded-[12px] bg-[#0D0D0F] border border-white/10 p-1">
            {(
              [
                { key: 'small', label: 'Küçük' },
                { key: 'medium', label: 'Orta' },
                { key: 'large', label: 'Büyük' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => updateReaderSettings({ fontSize: opt.key })}
                className={`px-2.5 py-1 rounded-[8px] text-xs font-medium transition-colors whitespace-nowrap ${
                  readerSettings.fontSize === opt.key
                    ? 'bg-[#DA1884] text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Font family */}
          <div className="flex items-center rounded-[12px] bg-[#0D0D0F] border border-white/10 p-1">
            <Type className="w-3.5 h-3.5 text-white/45 ml-1.5 mr-1" />
            <button
              type="button"
              onClick={() => updateReaderSettings({ fontFamily: 'serif' })}
              className={`px-2.5 py-1 rounded-[8px] text-xs font-medium transition-colors ${
                readerSettings.fontFamily === 'serif'
                  ? 'bg-[#DA1884] text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Serif
            </button>
            <button
              type="button"
              onClick={() => updateReaderSettings({ fontFamily: 'sans' })}
              className={`px-2.5 py-1 rounded-[8px] text-xs font-medium transition-colors ${
                readerSettings.fontFamily === 'sans'
                  ? 'bg-[#DA1884] text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Sans
            </button>
          </div>
        </div>
      </div>

      {/* Chapter Body or Locked Gate */}
      {loading ? (
        <div className="space-y-4 max-w-[68ch] mx-auto">
          <div className="h-8 w-2/3 bg-white/5 rounded-[12px] animate-pulse" />
          <div className="h-4 w-full bg-white/5 rounded animate-pulse" />
          <div className="h-4 w-5/6 bg-white/5 rounded animate-pulse" />
          <div className="h-4 w-4/5 bg-white/5 rounded animate-pulse" />
        </div>
      ) : !chapter ? (
        <div className="rounded-[12px] bg-[#18181C] border border-white/10 p-8 text-center">
          <p className="text-white font-medium">Bu kat bulunamadı.</p>
          <Link
            to={`/book/${book.id}`}
            className="mt-4 inline-flex items-center gap-2 rounded-[12px] bg-[#DA1884] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Katlar Listesine Dön
          </Link>
        </div>
      ) : isChapterLockedForViewer ? (
        <div className="max-w-lg mx-auto rounded-[12px] bg-[#18181C] border border-[#DA1884]/35 p-7 sm:p-9 text-center">
          <div className="w-14 h-14 rounded-full bg-[#DA1884]/15 border border-[#DA1884]/40 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6 text-[#F06AB4]" />
          </div>
          <p className="text-xs font-semibold text-[#F06AB4] uppercase tracking-wider">
            {chapter.order}. Kat · Kilitli
          </p>
          <h1 className="font-display font-bold text-2xl text-white mt-2">{chapter.title}</h1>
          <p className="text-sm text-white/65 mt-3 leading-relaxed">
            Bu kat kilitlidir ve şu anda okuyuculara kapalıdır.
          </p>

          <Link
            to={`/book/${book.id}`}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-6 py-3 min-h-[44px] text-sm font-semibold text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kitap Detayına Dön</span>
          </Link>
        </div>
      ) : (
        <article className="max-w-[68ch] mx-auto">
          <header className="mb-8 pb-6 border-b border-white/[0.07]">
            <p className="text-xs font-bold tracking-widest uppercase text-[#F06AB4] tabular-nums">
              {chapter.order}. Kat
            </p>
            <h1 className="font-display font-bold text-2xl sm:text-4xl text-white mt-2 text-balance">
              {chapter.title}
            </h1>
          </header>

          <div
            className={`${
              readerSettings.fontFamily === 'serif' ? 'font-reader-serif' : 'font-reader-sans'
            } ${FONT_SIZE_CLASS[readerSettings.fontSize]} text-white/90`}
          >
            {renderSafeRichNodes(chapter.content)}
          </div>
        </article>
      )}

      {/* Previous / Next Kat Navigation */}
      {chapters.length > 0 && (
        <nav className="max-w-[68ch] mx-auto mt-12 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            disabled={!prevChapter}
            onClick={() => prevChapter && navigate(`/read/${book.id}/${prevChapter.id}`)}
            className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#18181C] border border-white/10 hover:border-[#DA1884]/50 disabled:opacity-35 px-4 py-3 min-h-[44px] text-sm font-medium text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Önceki Kat</span>
          </button>

          <select
            aria-label="Kat seçin"
            value={chapter?.id || ''}
            onChange={(e) => navigate(`/read/${book.id}/${e.target.value}`)}
            className="rounded-[12px] bg-[#18181C] border border-white/10 px-4 py-3 min-h-[44px] text-sm text-white focus:border-[#DA1884] focus:outline-none"
          >
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id} className="bg-[#18181C] text-white">
                {ch.order}. Kat — {ch.title} {ch.isLocked && !authorReaderMode ? '(Kilitli)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!nextChapter}
            onClick={() => nextChapter && navigate(`/read/${book.id}/${nextChapter.id}`)}
            className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] disabled:opacity-35 px-4 py-3 min-h-[44px] text-sm font-semibold text-white transition-colors"
          >
            <span>Sonraki Kat</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </main>
  );
}
