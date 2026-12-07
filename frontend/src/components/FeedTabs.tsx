'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Tag } from '@/types';

/** "For you / Following / #topic" underline tabs above the story list. */
export default function FeedTabs({ loggedIn, topics }: { loggedIn: boolean; topics: Tag[] }) {
  const pathname = usePathname() || '/';
  const tabs = [
    { href: '/', label: 'For you' },
    ...(loggedIn ? [{ href: '/feed', label: 'Following' }] : []),
    ...topics.slice(0, 5).map(t => ({ href: `/tag/${encodeURIComponent(t.name)}`, label: t.name })),
  ];
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : decodeURIComponent(pathname) === decodeURIComponent(href);

  return (
    <nav className="tabs" aria-label="Feeds">
      {tabs.map(t => (
        <Link
          key={t.href}
          href={t.href}
          className={`tab${isActive(t.href) ? ' is-active' : ''}`}
          aria-current={isActive(t.href) ? 'page' : undefined}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
