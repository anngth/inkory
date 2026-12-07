import Link from 'next/link';
import type { Metadata } from 'next';
import { getSession, getTopics, serverFetch } from '@/lib/server/api';
import type { Article, PaginatedResponse } from '@/types';
import FeedLayout, { EmptyState } from '@/components/FeedLayout';
import StoryList from '@/components/StoryList';
import Hero from '@/components/Hero';

export const metadata: Metadata = {
  title: 'Inkory – Stories worth keeping',
  description: 'Read thoughtful stories and write your own, one idea at a time.',
};

export default async function HomePage() {
  const [user, topics, articles] = await Promise.all([
    getSession(),
    getTopics(),
    serverFetch<PaginatedResponse<Article>>('/articles?page=1&limit=10'),
  ]);

  return (
    <>
      {!user && <Hero />}
      <FeedLayout user={user} topics={topics}>
        <div id="stories" className="scroll-mt-16">
          {articles.data.length === 0 ? (
            <EmptyState
              title="No stories yet"
              body="Be the first to publish something worth reading."
              action={
                <Link href="/write" className="btn btn-dark">
                  Write a story
                </Link>
              }
            />
          ) : (
            <StoryList initial={articles} endpoint="/articles" />
          )}
        </div>
      </FeedLayout>
    </>
  );
}
