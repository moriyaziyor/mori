import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LockedBookModal } from './components/LockedBookModal';
import { MoriProvider } from './context/MoriContext';
import { AdminPage } from './pages/AdminPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { BooksPage } from './pages/BooksPage';
import { ContinueReadingPage } from './pages/ContinueReadingPage';
import { HomePage } from './pages/HomePage';
import { MyListPage } from './pages/MyListPage';
import { ReaderPage } from './pages/ReaderPage';

export default function App() {
  return (
    <ErrorBoundary>
      <MoriProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-[#0D0D0F] text-white">
            <Header />
            <div className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/books" element={<BooksPage />} />
                <Route path="/book/:id" element={<BookDetailPage />} />
                <Route path="/read/:bookId/:chapterId" element={<ReaderPage />} />
                <Route path="/listem" element={<MyListPage />} />
                <Route path="/devam-et" element={<ContinueReadingPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <Footer />
            <LockedBookModal />
          </div>
        </BrowserRouter>
      </MoriProvider>
    </ErrorBoundary>
  );
}
