import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  DEFAULT_SHOPIER_URL,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { SEED_BOOKS, SEED_CHAPTERS, SEED_QUESTIONS } from '../data/seedCatalog';
import { Book, Chapter, Question, ReaderSettings, ReadingProgress } from '../types/mori';
import {
  getMyListIds,
  getReaderSettings,
  getReadingProgressMap,
  getStoredAdminPin,
  getStoredAuthorReaderMode,
  hasViewedInSession,
  markViewedInSession,
  saveMyListIds,
  saveReaderSettings,
  saveReadingProgressItem,
  setStoredAdminPin,
  setStoredAuthorReaderMode,
} from '../utils/storage';

interface MoriContextValue {
  books: Book[];
  questions: Question[];
  loading: boolean;
  usingSeedCatalog: boolean;
  user: User | null;
  authReady: boolean;
  isFirebaseAdmin: boolean;
  adminUnlocked: boolean;
  authorReaderMode: boolean;
  myListIds: string[];
  progressMap: Record<string, ReadingProgress>;
  readerSettings: ReaderSettings;
  lockedBookModalOpen: boolean;
  openLockedBookModal: () => void;
  closeLockedBookModal: () => void;
  unlockWithPin: (pin: string) => boolean;
  changeAdminPin: (newPin: string) => void;
  setAuthorReaderMode: (active: boolean) => void;
  logoutAuthorSession: () => Promise<void>;
  signInAuthorWithGoogle: () => Promise<void>;
  toggleMyList: (bookId: string) => void;
  isInMyList: (bookId: string) => boolean;
  recordReadingProgress: (book: Book, chapter: Chapter, totalChapters: number) => void;
  updateReaderSettings: (next: Partial<ReaderSettings>) => void;
  incrementBookView: (bookId: string) => Promise<void>;
  fetchBookChapters: (bookId: string) => Promise<Chapter[]>;
  submitAnonymousQuestion: (text: string) => Promise<void>;
  // Author Studio mutations
  seedCatalogToFirestore: () => Promise<void>;
  saveBook: (bookData: Omit<Book, 'id' | 'createdAtMs' | 'updatedAtMs'> & { id?: string }) => Promise<string>;
  deleteBook: (bookId: string) => Promise<void>;
  toggleBookLock: (book: Book) => Promise<void>;
  saveChapter: (
    bookId: string,
    chapterData: Omit<Chapter, 'id' | 'createdAtMs' | 'updatedAtMs' | 'bookId'> & { id?: string }
  ) => Promise<string>;
  deleteChapter: (bookId: string, chapterId: string) => Promise<void>;
  reorderChapters: (bookId: string, orderedChapters: Chapter[]) => Promise<void>;
  replyToQuestion: (questionId: string, answer: string) => Promise<void>;
  deleteQuestion: (questionId: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const MoriContext = createContext<MoriContextValue | null>(null);

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    return Number((val as { seconds: number }).seconds) * 1000;
  }
  return Date.now();
}

export function MoriProvider({ children }: { children: React.ReactNode }) {
  const [books, setBooks] = useState<Book[]>(SEED_BOOKS);
  const [questions, setQuestions] = useState<Question[]>(SEED_QUESTIONS);
  const [usingSeedCatalog, setUsingSeedCatalog] = useState(true);
  const [loading, setLoading] = useState(true);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => getStoredAuthorReaderMode());
  const [authorReaderMode, setAuthorReaderModeState] = useState<boolean>(() =>
    getStoredAuthorReaderMode()
  );

  const [myListIds, setMyListIds] = useState<string[]>(() => getMyListIds());
  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>(() =>
    getReadingProgressMap()
  );
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(() => getReaderSettings());
  const [lockedBookModalOpen, setLockedBookModalOpen] = useState(false);

  const isFirebaseAdmin = Boolean(
    user && user.email === ADMIN_EMAIL && user.emailVerified
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const booksCol = collection(db, 'books');
      const booksQ = isFirebaseAdmin
        ? query(booksCol, limit(100))
        : query(booksCol, where('isPublished', '==', true), limit(100));

      const booksSnap = await getDocs(booksQ);
      if (booksSnap.empty) {
        setBooks(SEED_BOOKS);
        setUsingSeedCatalog(true);
      } else {
        const fetchedBooks: Book[] = booksSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            author: String(data.author || 'Mori'),
            genre: String(data.genre || 'Romantik'),
            synopsis: String(data.synopsis || ''),
            coverUrl: String(data.coverUrl || ''),
            isPublished: Boolean(data.isPublished),
            isFeatured: Boolean(data.isFeatured),
            isNew: Boolean(data.isNew),
            isLocked: Boolean(data.isLocked),
            shopierUrl: String(data.shopierUrl || DEFAULT_SHOPIER_URL),
            printedUrl: data.printedUrl ? String(data.printedUrl) : '',
            views: Number(data.views || 0),
            chapterCount: Number(data.chapterCount || 0),
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
          };
        });
        fetchedBooks.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setBooks(fetchedBooks);
        setUsingSeedCatalog(false);
      }

      const qCol = collection(db, 'questions');
      const qQuery = isFirebaseAdmin
        ? query(qCol, limit(100))
        : query(qCol, where('status', '==', 'answered'), limit(100));
      const qSnap = await getDocs(qQuery);
      if (!qSnap.empty) {
        const fetchedQs: Question[] = qSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            question: String(data.question || ''),
            answer: String(data.answer || ''),
            status: data.status === 'answered' ? 'answered' : 'pending',
            createdAtMs: tsToMs(data.createdAt),
            answeredAtMs: tsToMs(data.answeredAt),
          };
        });
        fetchedQs.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setQuestions(fetchedQs);
      } else {
        setQuestions(SEED_QUESTIONS);
      }
    } catch (error) {
      console.error('Veri yüklenirken hata oluştu:', error);
    } finally {
      setLoading(false);
    }
  }, [isFirebaseAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void refreshData();
  }, [authReady, refreshData]);

  const setAuthorReaderMode = useCallback((active: boolean) => {
    setAuthorReaderModeState(active);
    setStoredAuthorReaderMode(active);
  }, []);

  const unlockWithPin = useCallback(
    (pin: string) => {
      const expected = getStoredAdminPin();
      if (pin.trim() === expected) {
        setAdminUnlocked(true);
        setAuthorReaderMode(true);
        return true;
      }
      return false;
    },
    [setAuthorReaderMode]
  );

  const changeAdminPin = useCallback((newPin: string) => {
    const clean = newPin.trim();
    if (clean.length >= 4) {
      setStoredAdminPin(clean);
    }
  }, []);

  const logoutAuthorSession = useCallback(async () => {
    setAdminUnlocked(false);
    setAuthorReaderMode(false);
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // ignore signOut errors
      }
    }
  }, [setAuthorReaderMode]);

  const signInAuthorWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const toggleMyList = useCallback((bookId: string) => {
    setMyListIds((prev) => {
      const next = prev.includes(bookId)
        ? prev.filter((id) => id !== bookId)
        : [bookId, ...prev];
      saveMyListIds(next);
      return next;
    });
  }, []);

  const isInMyList = useCallback((bookId: string) => myListIds.includes(bookId), [myListIds]);

  const recordReadingProgress = useCallback(
    (book: Book, chapter: Chapter, totalChapters: number) => {
      const pct =
        totalChapters > 0
          ? Math.min(100, Math.max(8, Math.round((chapter.order / totalChapters) * 100)))
          : 100;
      const item: ReadingProgress = {
        bookId: book.id,
        chapterId: chapter.id,
        chapterOrder: chapter.order,
        chapterTitle: chapter.title,
        totalChapters,
        percentage: pct,
        updatedAt: Date.now(),
      };
      const next = saveReadingProgressItem(item);
      setProgressMap({ ...next });
    },
    []
  );

  const updateReaderSettings = useCallback((partial: Partial<ReaderSettings>) => {
    setReaderSettings((prev) => {
      const next = { ...prev, ...partial };
      saveReaderSettings(next);
      return next;
    });
  }, []);

  const incrementBookView = useCallback(
    async (bookId: string) => {
      if (hasViewedInSession(bookId)) return;
      markViewedInSession(bookId);
      setBooks((prev) =>
        prev.map((b) => (b.id === bookId ? { ...b, views: b.views + 1 } : b))
      );
      if (usingSeedCatalog) return;
      try {
        await updateDoc(doc(db, 'books', bookId), {
          views: increment(1),
        });
      } catch {
        // Non-blocking view telemetry
      }
    },
    [usingSeedCatalog]
  );

  const fetchBookChapters = useCallback(
    async (bookId: string): Promise<Chapter[]> => {
      if (usingSeedCatalog) {
        const list = SEED_CHAPTERS[bookId] || [];
        return [...list].sort((a, b) => a.order - b.order);
      }
      const path = `books/${bookId}/chapters`;
      try {
        const chCol = collection(db, 'books', bookId, 'chapters');
        const chQuery = isFirebaseAdmin
          ? query(chCol, limit(200))
          : query(chCol, where('isPublished', '==', true), limit(200));
        const snap = await getDocs(chQuery);
        const items: Chapter[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            bookId: String(data.bookId || bookId),
            title: String(data.title || ''),
            order: Number(data.order || 1),
            content: String(data.content || ''),
            isLocked: Boolean(data.isLocked),
            isPublished: Boolean(data.isPublished),
            createdAtMs: tsToMs(data.createdAt),
            updatedAtMs: tsToMs(data.updatedAt),
          };
        });
        items.sort((a, b) => a.order - b.order);
        return items;
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    },
    [isFirebaseAdmin, usingSeedCatalog]
  );

  const submitAnonymousQuestion = useCallback(async (text: string) => {
    const clean = text.trim();
    if (clean.length < 2 || clean.length > 600) {
      throw new Error('Soru en az 2, en fazla 600 karakter olmalıdır.');
    }
    const qId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const path = `questions/${qId}`;
    try {
      await setDoc(doc(db, 'questions', qId), {
        question: clean,
        answer: '',
        status: 'pending',
        createdAt: serverTimestamp(),
        answeredAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }, []);

  const seedCatalogToFirestore = useCallback(async () => {
    if (!isFirebaseAdmin) {
      throw new Error('Bulut kaydı için önce Google ile yazar doğrulaması yapmalısınız.');
    }
    const batch = writeBatch(db);
    for (const book of SEED_BOOKS) {
      const bookRef = doc(db, 'books', book.id);
      batch.set(bookRef, {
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const chapters = SEED_CHAPTERS[book.id] || [];
      for (const ch of chapters) {
        const chRef = doc(db, 'books', book.id, 'chapters', ch.id);
        batch.set(chRef, {
          bookId: book.id,
          title: ch.title,
          order: ch.order,
          content: ch.content,
          isLocked: ch.isLocked,
          isPublished: ch.isPublished,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    for (const q of SEED_QUESTIONS) {
      const qRef = doc(db, 'questions', q.id);
      batch.set(qRef, {
        question: q.question,
        answer: q.answer,
        status: q.status,
        createdAt: serverTimestamp(),
        answeredAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await refreshData();
  }, [isFirebaseAdmin, refreshData]);

  const saveBook = useCallback(
    async (bookData: Omit<Book, 'id' | 'createdAtMs' | 'updatedAtMs'> & { id?: string }) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      const bookId =
        bookData.id && /^[a-zA-Z0-9_-]+$/.test(bookData.id)
          ? bookData.id
          : `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const rawPrinted = (bookData.printedUrl || '').trim();
      const normalizedPrinted =
        rawPrinted &&
        !/^https?:\/\//i.test(rawPrinted) &&
        !rawPrinted.includes(':')
          ? `https://${rawPrinted}`
          : rawPrinted;

      const payload = {
        title: bookData.title.trim().slice(0, 140),
        author: bookData.author.trim().slice(0, 80) || 'Mori',
        genre: bookData.genre.trim().slice(0, 60) || 'Romantik',
        synopsis: bookData.synopsis.trim().slice(0, 2000),
        coverUrl: (bookData.coverUrl || '').slice(0, 500000),
        isPublished: Boolean(bookData.isPublished),
        isFeatured: Boolean(bookData.isFeatured),
        isNew: Boolean(bookData.isNew),
        isLocked: Boolean(bookData.isLocked),
        shopierUrl: (bookData.shopierUrl || DEFAULT_SHOPIER_URL).trim().slice(0, 300),
        printedUrl: normalizedPrinted.slice(0, 400),
        views: Math.max(0, Math.floor(bookData.views || 0)),
        chapterCount: Math.max(0, Math.floor(bookData.chapterCount || 0)),
      };

      const path = `books/${bookId}`;
      let isEdit = false;
      try {
        const bookRef = doc(db, 'books', bookId);
        const existingSnap = await getDoc(bookRef);
        isEdit = existingSnap.exists();
        if (isEdit) {
          await updateDoc(bookRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(bookRef, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshData();
        return bookId;
      } catch (error) {
        handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isFirebaseAdmin, refreshData]
  );

  const deleteBook = useCallback(
    async (bookId: string) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      const path = `books/${bookId}`;
      try {
        const chSnap = await getDocs(collection(db, 'books', bookId, 'chapters'));
        const batch = writeBatch(db);
        chSnap.docs.forEach((d) => batch.delete(d.ref));
        batch.delete(doc(db, 'books', bookId));
        await batch.commit();
        await refreshData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [isFirebaseAdmin, refreshData]
  );

  const toggleBookLock = useCallback(
    async (book: Book) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      if (usingSeedCatalog) {
        await seedCatalogToFirestore();
      }
      const nextLocked = !book.isLocked;
      const path = `books/${book.id}`;
      try {
        await updateDoc(doc(db, 'books', book.id), {
          isLocked: nextLocked,
          updatedAt: serverTimestamp(),
        });
        setBooks((prev) =>
          prev.map((b) => (b.id === book.id ? { ...b, isLocked: nextLocked } : b))
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isFirebaseAdmin, seedCatalogToFirestore, usingSeedCatalog]
  );

  const saveChapter = useCallback(
    async (
      bookId: string,
      chapterData: Omit<Chapter, 'id' | 'createdAtMs' | 'updatedAtMs' | 'bookId'> & { id?: string }
    ) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      const isEdit = Boolean(chapterData.id);
      const chapterId =
        chapterData.id && /^[a-zA-Z0-9_-]+$/.test(chapterData.id)
          ? chapterData.id
          : `kat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const path = `books/${bookId}/chapters/${chapterId}`;
      try {
        const ref = doc(db, 'books', bookId, 'chapters', chapterId);
        if (isEdit) {
          await updateDoc(ref, {
            title: chapterData.title.trim().slice(0, 160),
            order: Math.max(1, Math.floor(chapterData.order)),
            content: chapterData.content.slice(0, 200000),
            isLocked: Boolean(chapterData.isLocked),
            isPublished: Boolean(chapterData.isPublished),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            bookId,
            title: chapterData.title.trim().slice(0, 160),
            order: Math.max(1, Math.floor(chapterData.order)),
            content: chapterData.content.slice(0, 200000),
            isLocked: Boolean(chapterData.isLocked),
            isPublished: Boolean(chapterData.isPublished),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        // Sync chapterCount on parent book
        const chSnap = await getDocs(collection(db, 'books', bookId, 'chapters'));
        const pubCount = chSnap.docs.filter((d) => d.data().isPublished === true).length;
        await updateDoc(doc(db, 'books', bookId), {
          chapterCount: pubCount,
          updatedAt: serverTimestamp(),
        });
        await refreshData();
        return chapterId;
      } catch (error) {
        handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [isFirebaseAdmin, refreshData]
  );

  const deleteChapter = useCallback(
    async (bookId: string, chapterId: string) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      const path = `books/${bookId}/chapters/${chapterId}`;
      try {
        await deleteDoc(doc(db, 'books', bookId, 'chapters', chapterId));
        const chSnap = await getDocs(collection(db, 'books', bookId, 'chapters'));
        const pubCount = chSnap.docs.filter((d) => d.data().isPublished === true).length;
        await updateDoc(doc(db, 'books', bookId), {
          chapterCount: pubCount,
          updatedAt: serverTimestamp(),
        });
        await refreshData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [isFirebaseAdmin, refreshData]
  );

  const reorderChapters = useCallback(
    async (bookId: string, orderedChapters: Chapter[]) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      const batch = writeBatch(db);
      orderedChapters.forEach((ch, idx) => {
        batch.update(doc(db, 'books', bookId, 'chapters', ch.id), {
          order: idx + 1,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    },
    [isFirebaseAdmin]
  );

  const replyToQuestion = useCallback(
    async (questionId: string, answer: string) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      const path = `questions/${questionId}`;
      try {
        await updateDoc(doc(db, 'questions', questionId), {
          answer: answer.trim().slice(0, 2000),
          status: answer.trim() ? 'answered' : 'pending',
          answeredAt: serverTimestamp(),
        });
        await refreshData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isFirebaseAdmin, refreshData]
  );

  const deleteQuestion = useCallback(
    async (questionId: string) => {
      if (!isFirebaseAdmin) {
        throw new Error('Bulut kaydı için Google hesabınızla yazar doğrulaması yapın.');
      }
      const path = `questions/${questionId}`;
      try {
        await deleteDoc(doc(db, 'questions', questionId));
        await refreshData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [isFirebaseAdmin, refreshData]
  );

  const value = useMemo<MoriContextValue>(
    () => ({
      books,
      questions,
      loading,
      usingSeedCatalog,
      user,
      authReady,
      isFirebaseAdmin,
      adminUnlocked,
      authorReaderMode,
      myListIds,
      progressMap,
      readerSettings,
      lockedBookModalOpen,
      openLockedBookModal: () => setLockedBookModalOpen(true),
      closeLockedBookModal: () => setLockedBookModalOpen(false),
      unlockWithPin,
      changeAdminPin,
      setAuthorReaderMode,
      logoutAuthorSession,
      signInAuthorWithGoogle,
      toggleMyList,
      isInMyList,
      recordReadingProgress,
      updateReaderSettings,
      incrementBookView,
      fetchBookChapters,
      submitAnonymousQuestion,
      seedCatalogToFirestore,
      saveBook,
      deleteBook,
      toggleBookLock,
      saveChapter,
      deleteChapter,
      reorderChapters,
      replyToQuestion,
      deleteQuestion,
      refreshData,
    }),
    [
      books,
      questions,
      loading,
      usingSeedCatalog,
      user,
      authReady,
      isFirebaseAdmin,
      adminUnlocked,
      authorReaderMode,
      myListIds,
      progressMap,
      readerSettings,
      lockedBookModalOpen,
      unlockWithPin,
      changeAdminPin,
      setAuthorReaderMode,
      logoutAuthorSession,
      signInAuthorWithGoogle,
      toggleMyList,
      isInMyList,
      recordReadingProgress,
      updateReaderSettings,
      incrementBookView,
      fetchBookChapters,
      submitAnonymousQuestion,
      seedCatalogToFirestore,
      saveBook,
      deleteBook,
      toggleBookLock,
      saveChapter,
      deleteChapter,
      reorderChapters,
      replyToQuestion,
      deleteQuestion,
      refreshData,
    ]
  );

  return <MoriContext.Provider value={value}>{children}</MoriContext.Provider>;
}

export function useMori() {
  const ctx = useContext(MoriContext);
  if (!ctx) throw new Error('useMori must be used within MoriProvider');
  return ctx;
}
