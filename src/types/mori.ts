export interface Book {
  id: string;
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
  printedUrl?: string;
  views: number;
  chapterCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Chapter {
  id: string;
  bookId: string;
  title: string;
  order: number;
  content: string;
  isLocked: boolean;
  isPublished: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Question {
  id: string;
  question: string;
  answer: string;
  status: 'pending' | 'answered';
  createdAtMs: number;
  answeredAtMs: number;
}

export interface ReadingProgress {
  bookId: string;
  chapterId: string;
  chapterOrder: number;
  chapterTitle: string;
  totalChapters: number;
  percentage: number;
  updatedAt: number;
}

export type ReaderFontSize = 'small' | 'medium' | 'large';
export type ReaderFontFamily = 'serif' | 'sans';

export interface ReaderSettings {
  fontSize: ReaderFontSize;
  fontFamily: ReaderFontFamily;
}
