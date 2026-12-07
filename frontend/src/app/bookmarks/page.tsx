import Link from 'next/link';
import type { Metadata } from 'next';
import { getTopics, requireUser, serverFetch } from '@/lib/server/api';
import type { Article, PaginatedResponse } from '@/types';
import FeedLayout, { EmptyState } from '@/components/FeedLayout';
import StoryList from '@/components/StoryList';

export const metadata: Metadata = { title: 'Your library – Inkory' };

export default async function BookmarksPage() {
  const user = await requireUser();
  const [topics, bookmarks] = await Promise.all([
    getTopics(),
    serverFetch<PaginatedResponse<Article>>('/bookmarks?page=1&limit=10'),
  ]);

  return (
    <FeedLayout user={user} topics={topics} tabs={false}>
      <h1 className="pt-12 pb-6 text-[32px] sm:text-[42px] font-bold tracking-[-0.016em] text-ink">
        Your library
      </h1>
      <div className="tabs">
        <span className="tab is-active">Saved stories</span>
      </div>
      {bookmarks.data.length === 0 ? (
        <EmptyState
          title="No saved stories"
          body="Tap the bookmark icon on any story to keep it here for later."
          action={
            <Link href="/" className="btn btn-dark">
              Browse stories
            </Link>
          }
        />
      ) : (
        <StoryList initial={bookmarks} endpoint="/bookmarks" />
      )}
    </FeedLayout>
  );
}
