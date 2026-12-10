import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  BookOpenCheck,
  Check,
  CloudUpload,
  Crown,
  Edit3,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMori } from '../context/MoriContext';
import { ADMIN_EMAIL, DEFAULT_SHOPIER_URL } from '../firebase';
import { Book, Chapter } from '../types/mori';
import { BookCoverImage } from '../components/BookCoverImage';
import { RichTextEditor } from '../components/RichTextEditor';
import { compressCoverImage, sanitizeRichHtml } from '../utils/sanitizeHtml';
import { formatTurkishDate } from '../utils/storage';

type StudioTab = 'books' | 'questions';

interface BookFormState {
  id?: string;
  title: string;
  author: string;
  genre: string;
  synopsis: string;
  coverUrl: string;
  isPublished: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isLocked: boolean;
  shopierUrl: string;
  printedUrl: string;
  views: number;
  chapterCount: number;
}

interface ChapterFormState {
  id?: string;
  title: string;
  order: number;
  content: string;
  isLocked: boolean;
  isPublished: boolean;
}

const EMPTY_BOOK_FORM: BookFormState = {
  title: '',
  author: 'Mori',
  genre: 'Karanlık Romantik',
  synopsis: '',
  coverUrl: '',
  isPublished: true,
  isFeatured: false,
  isNew: true,
  isLocked: false,
  shopierUrl: DEFAULT_SHOPIER_URL,
  printedUrl: '',
  views: 0,
  chapterCount: 0,
};

export function AdminPage() {
  const navigate = useNavigate();
  const {
    books,
    questions,
    usingSeedCatalog,
    user,
    isFirebaseAdmin,
    adminUnlocked,
    authorReaderMode,
    unlockWithPin,
    setAuthorReaderMode,
    logoutAuthorSession,
    signInAuthorWithGoogle,
    seedCatalogToFirestore,
    saveBook,
    deleteBook,
    toggleBookLock,
    fetchBookChapters,
    saveChapter,
    deleteChapter,
    reorderChapters,
    replyToQuestion,
    deleteQuestion,
  } = useMori();

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<StudioTab>('books');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Book editor state
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookForm, setBookForm] = useState<BookFormState>(EMPTY_BOOK_FORM);
  const [deleteBookTarget, setDeleteBookTarget] = useState<Book | null>(null);

  // Chapter manager state
  const [managedBook, setManagedBook] = useState<Book | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [chapterForm, setChapterForm] = useState<ChapterFormState | null>(null);

  // Question reply drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const map: Record<string, string> = {};
    questions.forEach((q) => {
      map[q.id] = q.answer;
    });
    setReplyDrafts(map);
  }, [questions]);

  const notify = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unlockWithPin(pinInput)) {
      setPinError('');
      setPinInput('');
      notify('success', 'Yazar Stüdyosu açıldı ve Yazar Okuma Modu aktifleştirildi.');
    } else {
      setPinError('Hatalı şifre.');
    }
  };

  const handleGoogleConnect = async () => {
    setBusy(true);
    try {
      await signInAuthorWithGoogle();
      notify('success', 'Google yazar oturumu doğrulandı.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Google ile giriş yapılamadı.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSeedCloud = async () => {
    setBusy(true);
    try {
      await seedCatalogToFirestore();
      notify('success', 'Başlangıç kitapları ve katlar buluta aktarıldı.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Aktarım başarısız oldu.');
    } finally {
      setBusy(false);
    }
  };

  const openCreateBook = () => {
    setBookForm(EMPTY_BOOK_FORM);
    setBookModalOpen(true);
  };

  const openEditBook = (book: Book) => {
    setBookForm({
      id: book.id,
      title: book.title,
      author: book.author,
      genre: book.genre,
      synopsis: book.synopsis,
      coverUrl: book.coverUrl,
      isPublished: book.isPublished,
      isFeatured: book.isFeatured,
      isNew: book.isNew,
      isLocked: book.isLocked,
      shopierUrl: book.shopierUrl || DEFAULT_SHOPIER_URL,
      printedUrl: book.printedUrl || '',
      views: book.views,
      chapterCount: book.chapterCount,
    });
    setBookModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressCoverImage(file);
      setBookForm((prev) => ({ ...prev, coverUrl: compressed }));
      notify('success', 'Kapak görseli yüklendi.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Görsel yüklenemedi.');
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title.trim() || !bookForm.synopsis.trim()) {
      notify('error', 'Kitap başlığı ve özet zorunludur.');
      return;
    }
    setBusy(true);
    try {
      if (usingSeedCatalog && isFirebaseAdmin) {
        await seedCatalogToFirestore();
      }
      await saveBook(bookForm);
      setBookModalOpen(false);
      notify('success', 'Kitap kaydedildi.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Kitap kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDeleteBook = async () => {
    if (!deleteBookTarget) return;
    setBusy(true);
    try {
      await deleteBook(deleteBookTarget.id);
      if (managedBook?.id === deleteBookTarget.id) {
        setManagedBook(null);
      }
      setDeleteBookTarget(null);
      notify('success', 'Kitap silindi.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Kitap silinemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickToggleLock = async (book: Book) => {
    setBusy(true);
    try {
      await toggleBookLock(book);
      notify(
        'success',
        !book.isLocked ? `"${book.title}" kilitlendi.` : `"${book.title}" kilidi açıldı.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Kilit durumu güncellenemedi.');
    } finally {
      setBusy(false);
    }
  };

  const openManageChapters = async (book: Book) => {
    setManagedBook(book);
    setChapterForm(null);
    setLoadingChapters(true);
    try {
      const list = await fetchBookChapters(book.id);
      setChapters(list);
    } finally {
      setLoadingChapters(false);
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedBook || !chapterForm) return;
    if (!chapterForm.title.trim()) {
      notify('error', 'Kat başlığı boş olamaz.');
      return;
    }
    setBusy(true);
    try {
      if (usingSeedCatalog && isFirebaseAdmin) {
        await seedCatalogToFirestore();
      }
      await saveChapter(managedBook.id, {
        ...chapterForm,
        content: sanitizeRichHtml(chapterForm.content),
      });
      const updated = await fetchBookChapters(managedBook.id);
      setChapters(updated);
      setChapterForm(null);
      notify('success', 'Kat kaydedildi.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Kat kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteChapter = async (chapterId: string) => {
    if (!managedBook) return;
    setBusy(true);
    try {
      await deleteChapter(managedBook.id, chapterId);
      const updated = await fetchBookChapters(managedBook.id);
      setChapters(updated);
      notify('success', 'Kat silindi.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Kat silinemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveChapter = async (index: number, dir: -1 | 1) => {
    if (!managedBook) return;
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= chapters.length) return;
    const reordered = [...chapters];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const normalized = reordered.map((c, idx) => ({ ...c, order: idx + 1 }));
    setChapters(normalized);
    try {
      await reorderChapters(managedBook.id, normalized);
      notify('success', 'Kat sıralaması güncellendi.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Sıralama güncellenemedi.');
    }
  };

  const handleReplyQuestion = async (questionId: string) => {
    const answer = replyDrafts[questionId] || '';
    if (!answer.trim()) {
      notify('error', 'Yanıt metni boş olamaz.');
      return;
    }
    setBusy(true);
    try {
      if (usingSeedCatalog && isFirebaseAdmin) {
        await seedCatalogToFirestore();
      }
      await replyToQuestion(questionId, answer);
      notify('success', 'Yanıt kaydedildi ve ana sayfada yayınlandı.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Yanıt kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    setBusy(true);
    try {
      await deleteQuestion(questionId);
      notify('success', 'Soru silindi.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Soru silinemedi.');
    } finally {
      setBusy(false);
    }
  };

  // PIN Lock Gate
  if (!adminUnlocked) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-[12px] bg-[#18181C] border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-[#DA1884]/15 border border-[#DA1884]/40 flex items-center justify-center mb-4">
            <Crown className="w-5 h-5 text-[#DA1884]" />
          </div>
          <h1 className="font-display font-bold text-2xl text-white">Yazar Stüdyosu</h1>
          <p className="text-sm text-white/65 mt-1.5 leading-relaxed">
            Giriş yaptığınızda Yazar Stüdyosu ve <strong>Yazar Okuma Modu</strong> aktif olur.
          </p>

          <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-pin"
                className="block text-xs font-semibold text-white/75 mb-2"
              >
                Yazar Şifresi
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-pin"
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Şifreyi girin"
                  className="w-full min-h-[46px] rounded-[12px] bg-[#0D0D0F] border border-white/10 focus:border-[#DA1884] focus:outline-none pl-10 pr-4 text-sm text-white"
                />
              </div>
              {pinError && <p className="text-xs text-rose-400 mt-2">{pinError}</p>}
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] text-white font-semibold text-sm transition-colors"
            >
              Giriş Yap ve Yazar Okuma Modunu Aç
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-16">
      {/* Studio Top Bar */}
      <div className="rounded-[12px] bg-[#18181C] border border-white/[0.08] p-5 sm:p-6 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display font-bold text-2xl text-white">Yazar Stüdyosu</h1>
            {authorReaderMode && (
              <span className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#DA1884]/15 border border-[#DA1884]/40 px-3 py-1 text-xs font-semibold text-[#F06AB4]">
                <BookOpenCheck className="w-3.5 h-3.5 text-[#DA1884]" />
                <span>Yazar Okuma Modu Aktif</span>
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-white/60 mt-1">
            Kitapları, katları, kilit durumlarını ve anonim soruları yönetin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAuthorReaderMode(!authorReaderMode)}
            className={`inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 min-h-[42px] text-xs font-semibold transition-colors whitespace-nowrap ${
              authorReaderMode
                ? 'bg-[#DA1884] text-white'
                : 'bg-[#0D0D0F] border border-white/10 text-white/80 hover:border-[#DA1884]/50'
            }`}
          >
            <BookOpenCheck className="w-4 h-4" />
            <span>
              Yazar Okuma Modu: {authorReaderMode ? 'Açık' : 'Kapalı'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthorReaderMode(true);
              navigate('/books');
            }}
            className="inline-flex items-center gap-2 rounded-[12px] bg-[#24242C] hover:bg-[#2E2E38] border border-white/10 px-4 py-2.5 min-h-[42px] text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#F06AB4]" />
            <span>Okuma Görünümüne Geç</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              await logoutAuthorSession();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 rounded-[12px] bg-[#0D0D0F] border border-white/10 hover:border-rose-500/40 px-4 py-2.5 min-h-[42px] text-xs font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Çıkış yap</span>
          </button>
        </div>
      </div>

      {/* Google Cloud Auth Banner */}
      {!isFirebaseAdmin ? (
        <div className="rounded-[12px] bg-[#18181C] border border-[#DA1884]/40 p-4 sm:p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#F06AB4] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">
                Bulut Veritabanı Kaydı İçin Google Doğrulaması Gerekli
              </p>
              <p className="text-xs text-white/65 mt-0.5">
                {user
                  ? `Bağlı hesap (${user.email}) yetkili yazar (${ADMIN_EMAIL}) değil.`
                  : `Yazar Okuma Modu şu an aktif. Kitap ve soru değişikliklerini Firestore'a kaydetmek için ${ADMIN_EMAIL} hesabıyla bağlanın.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleConnect}
            className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Google ile Bağlan</span>
          </button>
        </div>
      ) : (
        usingSeedCatalog && (
          <div className="rounded-[12px] bg-[#18181C] border border-white/10 p-4 sm:p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white">
                Başlangıç Kitaplarını Buluta Aktar
              </p>
              <p className="text-xs text-white/65 mt-0.5">
                Mevcut örnek kitapları ve katları Firestore veritabanınıza tek tıkla aktarabilirsiniz.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedCloud}
              className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <CloudUpload className="w-4 h-4" />
              <span>Buluta Aktar</span>
            </button>
          </div>
        )
      )}

      {statusMessage && (
        <div
          className={`mb-5 rounded-[12px] border px-4 py-3 text-xs font-medium ${
            statusMessage.type === 'success'
              ? 'bg-[#DA1884]/15 border-[#DA1884]/40 text-[#F06AB4]'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#18181C] border border-white/[0.07]">
          <button
            type="button"
            onClick={() => setActiveTab('books')}
            className={`px-4 py-2 rounded-[10px] text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 ${
              activeTab === 'books'
                ? 'bg-[#DA1884] text-white'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Kitaplar ({books.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('questions')}
            className={`px-4 py-2 rounded-[10px] text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 ${
              activeTab === 'questions'
                ? 'bg-[#DA1884] text-white'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Sorular ({questions.length})</span>
          </button>
        </div>

        {activeTab === 'books' && (
          <button
            type="button"
            onClick={openCreateBook}
            className="inline-flex items-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Kitap</span>
          </button>
        )}
      </div>

      {/* Books Tab */}
      {activeTab === 'books' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={managedBook ? 'lg:col-span-6 space-y-3' : 'lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4'}>
            {books.map((book) => (
              <div
                key={book.id}
                className={`rounded-[12px] bg-[#18181C] border p-4 flex gap-4 transition-colors ${
                  managedBook?.id === book.id
                    ? 'border-[#DA1884]/70'
                    : 'border-white/[0.07]'
                }`}
              >
                <div className="w-20 h-28 rounded-[10px] overflow-hidden bg-[#121216] shrink-0">
                  <BookCoverImage coverUrl={book.coverUrl} title={book.title} />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-white text-base truncate">
                        {book.title}
                      </h3>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleQuickToggleLock(book)}
                        title={book.isLocked ? 'Kilidi Aç' : 'Kitabı Kilitle'}
                        className={`inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0 ${
                          book.isLocked
                            ? 'bg-[#DA1884]/20 border border-[#DA1884]/50 text-[#F06AB4]'
                            : 'bg-white/5 border border-white/10 text-white/70 hover:text-white'
                        }`}
                      >
                        {book.isLocked ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Kilitli</span>
                          </>
                        ) : (
                          <>
                            <LockOpen className="w-3 h-3" />
                            <span>Kilitle</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-white/55 mt-1 truncate">
                      {book.author} · {book.genre} · {book.chapterCount} kat
                    </p>
                    <p className="text-[11px] text-white/45 mt-1">
                      {book.isPublished ? 'Yayında' : 'Taslak'}
                      {book.isFeatured ? ' · Öne Çıkan' : ''}
                      {book.printedUrl ? ' · Basılı Link Var' : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => openManageChapters(book)}
                      className="px-3 py-1.5 rounded-[10px] bg-[#DA1884]/15 hover:bg-[#DA1884]/25 text-[#F06AB4] text-xs font-semibold transition-colors"
                    >
                      Katlar
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditBook(book)}
                      className="px-3 py-1.5 rounded-[10px] bg-white/5 hover:bg-white/10 text-white/85 text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Düzenle</span>
                    </button>
                    <Link
                      to={`/book/${book.id}`}
                      className="px-3 py-1.5 rounded-[10px] bg-white/5 hover:bg-white/10 text-white/85 text-xs font-medium"
                    >
                      Oku
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteBookTarget(book)}
                      className="px-2.5 py-1.5 rounded-[10px] bg-white/5 hover:bg-rose-500/20 text-white/60 hover:text-rose-300 text-xs"
                      aria-label="Kitabı Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Chapter Manager Panel */}
          {managedBook && (
            <div className="lg:col-span-6 rounded-[12px] bg-[#18181C] border border-white/[0.08] p-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
                <div className="min-w-0">
                  <p className="text-xs text-[#F06AB4] font-semibold">Kat Yönetimi</p>
                  <h2 className="font-display font-bold text-lg text-white truncate">
                    {managedBook.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setChapterForm({
                        title: '',
                        order: chapters.length + 1,
                        content: '<p></p>',
                        isLocked: false,
                        isPublished: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#DA1884] hover:bg-[#C01574] px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Kat Ekle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setManagedBook(null);
                      setChapterForm(null);
                    }}
                    className="w-8 h-8 rounded-[10px] bg-white/5 flex items-center justify-center text-white/60 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {chapterForm ? (
                <form onSubmit={handleSaveChapter} className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-3">
                      <label className="block text-xs text-white/65 mb-1.5">Kat Başlığı</label>
                      <input
                        type="text"
                        required
                        value={chapterForm.title}
                        onChange={(e) =>
                          setChapterForm({ ...chapterForm, title: e.target.value })
                        }
                        className="w-full min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-white/65 mb-1.5">Sıra</label>
                      <input
                        type="number"
                        min={1}
                        value={chapterForm.order}
                        onChange={(e) =>
                          setChapterForm({
                            ...chapterForm,
                            order: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white tabular-nums focus:border-[#DA1884] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs text-white/85 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={chapterForm.isLocked}
                        onChange={(e) =>
                          setChapterForm({ ...chapterForm, isLocked: e.target.checked })
                        }
                        className="accent-[#DA1884] w-4 h-4"
                      />
                      <span>Kilitli Kat</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-white/85 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={chapterForm.isPublished}
                        onChange={(e) =>
                          setChapterForm({ ...chapterForm, isPublished: e.target.checked })
                        }
                        className="accent-[#DA1884] w-4 h-4"
                      />
                      <span>Yayında (Kapalıysa Taslak)</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs text-white/65 mb-1.5">Bölüm Metni</label>
                    <RichTextEditor
                      value={chapterForm.content}
                      onChange={(html) => setChapterForm({ ...chapterForm, content: html })}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setChapterForm(null)}
                      className="px-4 py-2.5 rounded-[12px] bg-white/5 text-xs font-medium text-white/75"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-5 py-2.5 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] text-xs font-semibold text-white"
                    >
                      {busy ? 'Kaydediliyor...' : 'Katı Kaydet'}
                    </button>
                  </div>
                </form>
              ) : loadingChapters ? (
                <div className="py-8 text-center text-xs text-white/50">Yükleniyor...</div>
              ) : chapters.length === 0 ? (
                <div className="py-8 text-center text-xs text-white/55">
                  Bu kitapta henüz kat yok. "Kat Ekle" ile ilk katı oluşturabilirsiniz.
                </div>
              ) : (
                <div className="mt-4 divide-y divide-white/[0.06]">
                  {chapters.map((ch, idx) => (
                    <div
                      key={ch.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          <span className="text-[#F06AB4] tabular-nums mr-2">
                            {ch.order}. Kat
                          </span>
                          {ch.title}
                        </p>
                        <p className="text-[11px] text-white/50 mt-0.5">
                          {ch.isPublished ? 'Yayında' : 'Taslak'}
                          {ch.isLocked ? ' · Kilitli' : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveChapter(idx, -1)}
                          className="w-8 h-8 rounded-[8px] bg-white/5 hover:bg-white/10 disabled:opacity-30 flex items-center justify-center text-white/75"
                          title="Yukarı taşı"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === chapters.length - 1}
                          onClick={() => handleMoveChapter(idx, 1)}
                          className="w-8 h-8 rounded-[8px] bg-white/5 hover:bg-white/10 disabled:opacity-30 flex items-center justify-center text-white/75"
                          title="Aşağı taşı"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setChapterForm({
                              id: ch.id,
                              title: ch.title,
                              order: ch.order,
                              content: ch.content,
                              isLocked: ch.isLocked,
                              isPublished: ch.isPublished,
                            })
                          }
                          className="w-8 h-8 rounded-[8px] bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/80"
                          title="Düzenle"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteChapter(ch.id)}
                          className="w-8 h-8 rounded-[8px] bg-white/5 hover:bg-rose-500/20 flex items-center justify-center text-white/60 hover:text-rose-300"
                          title="Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Questions Tab */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          {questions.length === 0 ? (
            <div className="rounded-[12px] bg-[#18181C] border border-white/[0.06] p-8 text-center text-sm text-white/60">
              Henüz gelen anonim soru bulunmuyor.
            </div>
          ) : (
            questions.map((q) => (
              <div
                key={q.id}
                className="rounded-[12px] bg-[#18181C] border border-white/[0.07] p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-white/50 tabular-nums">
                      Anonim · {formatTurkishDate(q.createdAtMs)} ·{' '}
                      <span
                        className={
                          q.status === 'answered' ? 'text-[#F06AB4]' : 'text-amber-300'
                        }
                      >
                        {q.status === 'answered' ? 'Yanıtlandı' : 'Yanıt Bekliyor'}
                      </span>
                    </p>
                    <p className="text-base font-medium text-white mt-1.5">{q.question}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="w-9 h-9 rounded-[10px] bg-white/5 hover:bg-rose-500/20 flex items-center justify-center text-white/60 hover:text-rose-300 shrink-0"
                    title="Soruyu sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row gap-3">
                  <textarea
                    rows={2}
                    value={replyDrafts[q.id] ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Yazar yanıtını yazın..."
                    className="flex-1 rounded-[12px] bg-[#0D0D0F] border border-white/10 focus:border-[#DA1884] focus:outline-none p-3 text-sm text-white resize-none"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReplyQuestion(q.id)}
                    className="self-end sm:self-stretch inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
                  >
                    <Check className="w-4 h-4" />
                    <span>{q.status === 'answered' ? 'Yanıtı Güncelle' : 'Yanıtla'}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Book Create/Edit Modal */}
      {bookModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setBookModalOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-[12px] bg-[#18181C] border border-white/10 p-6 my-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display font-bold text-xl text-white">
                {bookForm.id ? 'Kitabı Düzenle' : 'Yeni Kitap Ekle'}
              </h2>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="w-9 h-9 rounded-[10px] bg-white/5 flex items-center justify-center text-white/65 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-white/70 mb-1.5">Başlık</label>
                  <input
                    type="text"
                    required
                    value={bookForm.title}
                    onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                    className="w-full min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1.5">Yazar</label>
                  <input
                    type="text"
                    required
                    value={bookForm.author}
                    onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                    className="w-full min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-white/70 mb-1.5">Tür</label>
                  <input
                    type="text"
                    required
                    value={bookForm.genre}
                    onChange={(e) => setBookForm({ ...bookForm, genre: e.target.value })}
                    className="w-full min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/70 mb-1.5">Shopier Linki</label>
                  <input
                    type="url"
                    value={bookForm.shopierUrl}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, shopierUrl: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-white/70 mb-1.5">
                  Basılı Kitap Satın Alma Linki (İsteğe bağlı)
                </label>
                <input
                  type="url"
                  maxLength={400}
                  value={bookForm.printedUrl}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, printedUrl: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none"
                />
                <p className="text-[11px] text-white/45 mt-1">
                  Eklediğinizde kitabın detay sayfasında bölümlerin üstünde &quot;Basılı Olarak Satın Al&quot; butonu görünür.
                </p>
              </div>

              <div>
                <label className="block text-xs text-white/70 mb-1.5">Özet</label>
                <textarea
                  rows={3}
                  required
                  value={bookForm.synopsis}
                  onChange={(e) => setBookForm({ ...bookForm, synopsis: e.target.value })}
                  className="w-full rounded-[12px] bg-[#0D0D0F] border border-white/10 p-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs text-white/70 mb-1.5">
                  Kapak Görseli (Dosya yükleyin veya URL girin)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={bookForm.coverUrl}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, coverUrl: e.target.value })
                    }
                    placeholder="Görsel URL veya boş bırakın..."
                    className="flex-1 min-h-[42px] rounded-[12px] bg-[#0D0D0F] border border-white/10 px-3.5 text-sm text-white focus:border-[#DA1884] focus:outline-none"
                  />
                  <label className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#24242C] hover:bg-[#2F2F39] border border-white/10 px-4 min-h-[42px] text-xs font-medium text-white cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5 text-[#F06AB4]" />
                    <span>Kapak Yükle</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-white/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookForm.isPublished}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isPublished: e.target.checked })
                    }
                    className="accent-[#DA1884] w-4 h-4"
                  />
                  <span>Yayında mı</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-white/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookForm.isFeatured}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isFeatured: e.target.checked })
                    }
                    className="accent-[#DA1884] w-4 h-4"
                  />
                  <span>Öne Çıkan</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-white/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookForm.isNew}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isNew: e.target.checked })
                    }
                    className="accent-[#DA1884] w-4 h-4"
                  />
                  <span>Yeni</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#F06AB4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookForm.isLocked}
                    onChange={(e) =>
                      setBookForm({ ...bookForm, isLocked: e.target.checked })
                    }
                    className="accent-[#DA1884] w-4 h-4"
                  />
                  <span>Kitabı Kilitle</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="px-4 py-2.5 rounded-[12px] bg-white/5 text-xs font-medium text-white/75"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 rounded-[12px] bg-[#DA1884] hover:bg-[#C01574] text-xs font-semibold text-white"
                >
                  {busy ? 'Kaydediliyor...' : 'Kitabı Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Book Confirmation Modal */}
      {deleteBookTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteBookTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-[12px] bg-[#18181C] border border-white/10 p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-bold text-lg text-white">Kitabı Sil</h3>
            <p className="text-sm text-white/70 mt-2">
              <strong>{deleteBookTarget.title}</strong> ve tüm katları kalıcı olarak silinecek.
              Devam etmek istiyor musunuz?
            </p>
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteBookTarget(null)}
                className="flex-1 py-2.5 rounded-[12px] bg-white/5 text-xs font-medium text-white/80"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmDeleteBook}
                className="flex-1 py-2.5 rounded-[12px] bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
