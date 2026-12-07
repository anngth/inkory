import Link from 'next/link';
import type { Metadata } from 'next';
import { getTopics, requireUser, serverFetch } from '@/lib/server/api';
import type { Article, PaginatedResponse } from '@/types';
import FeedLayout, { EmptyState } from '@/components/FeedLayout';
import StoryList from '@/components/StoryList';

export const metadata: Metadata = { title: 'Following – Inkory' };

export default async function FeedPage() {
  const user = await requireUser();
  const [topics, articles] = await Promise.all([
    getTopics(),
    serverFetch<PaginatedResponse<Article>>('/articles/feed?page=1&limit=10'),
  ]);

  return (
    <FeedLayout user={user} topics={topics}>
      {articles.data.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          body="Follow writers you enjoy and their new stories will show up here."
          action={
            <Link href="/" className="btn btn-dark">
              Find stories to read
            </Link>
          }
        />
      ) : (
        <StoryList initial={articles} endpoint="/articles/feed" />
      )}
    </FeedLayout>
  );
}
