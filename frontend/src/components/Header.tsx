'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { Bookmark, LogOut, Search, Settings, SquarePen, User } from 'lucide-react';
import Avatar from '@/components/Avatar';

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span
      className={`font-display text-[28px] leading-none font-bold tracking-[-0.03em] text-ink ${className}`}
    >
      Inkory
    </span>
  );
}

export default function Header() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [q, setQ] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Writing screen shows its own minimal bar
  const isEditor =
    pathname === '/write' || /\/article\/[^/]+\/edit$/.test(pathname);

  // Close the account menu on navigation
  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  const isLanding = !user && pathname === '/';

  return (
    <header
      className={`sticky top-0 z-50 ${isLanding ? 'bg-hero border-b border-ink' : 'bg-page border-b border-line'}`}
    >
      <div className="px-6 h-[57px] flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <Link href="/" aria-label="Inkory home">
            <Wordmark />
          </Link>

          {!isEditor && !isLanding && (
            <form onSubmit={submitSearch} className="hidden md:block" role="search">
              <label className="flex items-center gap-2 bg-soft rounded-full h-10 px-3 w-[240px] text-ink-2 focus-within:text-ink">
                <Search size={20} strokeWidth={1.5} />
                <input
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  placeholder="Search"
                  aria-label="Search stories"
                  className="bg-transparent outline-none text-sm w-full text-ink placeholder:text-ink-2"
                />
              </label>
            </form>
          )}
        </div>

        <div className="flex items-center gap-6">
          {user ? (
            <>
              {!isEditor && (
                <>
                  <Link href="/search" className="icon-btn md:hidden" aria-label="Search">
                    <Search size={22} strokeWidth={1.5} />
                  </Link>
                  <Link href="/write" className="icon-btn text-sm" aria-label="Write">
                    <SquarePen size={22} strokeWidth={1.5} />
                    <span className="hidden sm:inline">Write</span>
                  </Link>
                </>
              )}

              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(o => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex rounded-full"
                >
                  <Avatar name={user.username} src={user.avatar} size={32} />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-3 w-60 bg-page rounded shadow-[0_2px_10px_rgba(0,0,0,0.15)] border border-line py-2 text-sm"
                  >
                    <MenuLink to={`/profile/${user.username}`} icon={<User size={20} strokeWidth={1.5} />}>
                      Profile
                    </MenuLink>
                    <MenuLink to="/bookmarks" icon={<Bookmark size={20} strokeWidth={1.5} />}>
                      Library
                    </MenuLink>
                    <MenuLink to="/settings" icon={<Settings size={20} strokeWidth={1.5} />}>
                      Settings
                    </MenuLink>
                    <div className="my-2 border-t border-line" />
                    <button
                      role="menuitem"
                      onClick={async () => {
                        setMenuOpen(false);
                        await logout();
                        router.push('/');
                        router.refresh();
                      }}
                      className="w-full flex items-center gap-4 px-6 py-2 text-ink-2 hover:text-ink"
                    >
                      <LogOut size={20} strokeWidth={1.5} />
                      Sign out
                      <span className="ml-auto truncate text-xs text-ink-3 max-w-[90px]">
                        {user.username}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/write" className="hidden sm:inline text-sm text-ink">
                Write
              </Link>
              <Link href="/login" className="text-sm text-ink">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-dark">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuLink({
  to,
  icon,
  children,
}: {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      role="menuitem"
      href={to}
      className="flex items-center gap-4 px-6 py-2 text-ink-2 hover:text-ink"
    >
      {icon}
      {children}
    </Link>
  );
}
