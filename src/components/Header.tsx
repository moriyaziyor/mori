import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpenCheck, LogOut } from 'lucide-react';
import { useMori } from '../context/MoriContext';

export function Header() {
  const { authorReaderMode, setAuthorReaderMode, adminUnlocked, logoutAuthorSession } = useMori();
  const navigate = useNavigate();

  const handleToggleReaderMode = () => {
    if (authorReaderMode) {
      setAuthorReaderMode(false);
    } else {
      setAuthorReaderMode(true);
      navigate('/books');
    }
  };

  const handleLogout = async () => {
    await logoutAuthorSession();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0D0D0F]/92 backdrop-blur-md border-b border-white/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <Link
          to="/"
          className="font-display font-extrabold text-[26px] leading-none tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DA1884] rounded-md"
        >
          <span className="text-[#DA1884]">mori</span>
          <span className="text-[#F06AB4]">.</span>
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-white/70">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                isActive ? 'text-white' : ''
              }`
            }
          >
            Ana Sayfa
          </NavLink>
          <NavLink
            to="/books"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                isActive ? 'text-white' : ''
              }`
            }
          >
            Tüm Kitaplar
          </NavLink>
          <NavLink
            to="/devam-et"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                isActive ? 'text-white' : ''
              }`
            }
          >
            Okumaya Devam Et
          </NavLink>
          <NavLink
            to="/listem"
            className={({ isActive }) =>
              `whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                isActive ? 'text-white' : ''
              }`
            }
          >
            Listem
          </NavLink>
        </nav>

        {/* Zone 3: Author Reader Mode badge & logout (shown only when author session is active) */}
        <div className="flex items-center gap-2 shrink-0">
          {authorReaderMode && (
            <Link
              to="/admin"
              className="flex items-center gap-1.5 rounded-[12px] bg-[#DA1884]/15 border border-[#DA1884]/40 px-2.5 py-1.5 text-xs font-semibold text-[#F06AB4] whitespace-nowrap shrink-0"
            >
              <BookOpenCheck className="w-3.5 h-3.5 text-[#DA1884] shrink-0" />
              <span className="hidden sm:inline">Yazar Okuma Modu</span>
              <span className="sm:hidden">Yazar Modu</span>
            </Link>
          )}

          {adminUnlocked && !authorReaderMode && (
            <button
              type="button"
              onClick={handleToggleReaderMode}
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#18181C] border border-white/10 hover:border-[#DA1884]/50 px-3 py-1.5 text-xs font-medium text-white/85 transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpenCheck className="w-3.5 h-3.5 text-[#DA1884]" />
              <span>Yazar Okuma Modu</span>
            </button>
          )}

          {(authorReaderMode || adminUnlocked) && (
            <button
              type="button"
              onClick={handleLogout}
              title="Çıkış yap"
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#18181C] border border-white/10 hover:border-white/25 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Çıkış yap</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
