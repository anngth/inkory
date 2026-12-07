import Link from 'next/link';
import type { Tag, User } from '@/types';
import FeedTabs from '@/components/FeedTabs';

function Sidebar({ user, topics }: { user: User | null; topics: Tag[] }) {
  return (
    <aside className="hidden lg:block border-l border-line pl-10 min-h-[calc(100vh-57px)]">
      <div className="sticky top-[57px] pt-10 pb-10 space-y-10">
        {!user && (
          <section className="bg-hero rounded p-5">
            <h2 className="font-bold text-base text-ink">Writing on Inkory</h2>
            <p className="mt-3 text-sm text-ink-2 leading-5">
              Draft in Markdown, publish when you are ready, and find readers who care about
              the same things you do.
            </p>
            <Link href="/register" className="btn btn-dark mt-4">
              Start writing
            </Link>
          </section>
        )}

        {topics.length > 0 && (
          <section>
            <h2 className="font-medium text-base text-ink mb-4">Recommended topics</h2>
            <div className="flex flex-wrap gap-2">
              {topics.map(t => (
                <Link key={t.id} href={`/tag/${encodeURIComponent(t.name)}`} className="chip">
                  {t.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {user && (
          <section>
            <h2 className="font-medium text-base text-ink mb-3">Your shortcuts</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/write" className="text-ink-2 hover:text-ink">
                  Write a story
                </Link>
              </li>
              <li>
                <Link href="/bookmarks" className="text-ink-2 hover:text-ink">
                  Your library
                </Link>
              </li>
              <li>
                <Link href={`/profile/${user.username}`} className="text-ink-2 hover:text-ink">
                  Your stories
                </Link>
              </li>
            </ul>
          </section>
        )}

        <footer className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-3">
          <Link href="/search" className="hover:text-ink-2">
            Search
          </Link>
          <Link href="/write" className="hover:text-ink-2">
            Write
          </Link>
          <span>© {new Date().getFullYear()} Inkory</span>
        </footer>
      </div>
    </aside>
  );
}

/**
 * Two-column reading layout: main column (max 728px) + topics sidebar.
 * Server component: the caller passes the session and popular topics.
 */
export default function FeedLayout({
  user,
  topics,
  tabs = true,
  children,
}: {
  user: User | null;
  topics: Tag[];
  /** Show the For you / Following / topic tabs above the content. */
  tabs?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1192px] px-6 lg:grid lg:grid-cols-[minmax(0,728px)_368px] lg:justify-between">
      <main className="min-w-0 lg:pr-6">
        {tabs && (
          <div className="sticky top-[57px] z-10 bg-page pt-6">
            <FeedTabs loggedIn={!!user} topics={topics} />
          </div>
        )}
        {children}
      </main>
      <Sidebar user={user} topics={topics} />
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-20 text-center">
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      {body && <p className="mt-3 text-ink-2 max-w-md mx-auto">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
