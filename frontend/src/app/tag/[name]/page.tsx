import type { Metadata } from 'next';
import { getSession, getTopics, serverFetch } from '@/lib/server/api';
import type { Article, PaginatedResponse } from '@/types';
import FeedLayout, { EmptyState } from '@/components/FeedLayout';
import StoryList from '@/components/StoryList';

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  const tag = decodeURIComponent(name);
  return { title: `${tag} – Inkory`, description: `Stories about ${tag} on Inkory.` };
}

export default async function TagPage({ params }: Props) {
  const { name } = await params;
  const tag = decodeURIComponent(name);
  const endpoint = `/articles?tag=${encodeURIComponent(tag)}`;
  const [user, topics, articles] = await Promise.all([
    getSession(),
    getTopics(),
    serverFetch<PaginatedResponse<Article>>(`${endpoint}&page=1&limit=10`),
  ]);

  return (
    <FeedLayout user={user} topics={topics}>
      <header className="pt-10 pb-4 text-center">
        <p className="text-[13px] uppercase tracking-[0.15em] text-ink-2">Topic</p>
        <h1 className="mt-2 text-[36px] sm:text-[42px] font-bold tracking-[-0.016em] text-ink capitalize break-words">
          {tag}
        </h1>
      </header>
      {articles.data.length === 0 ? (
        <EmptyState title="No stories in this topic yet" />
      ) : (
        <StoryList key={tag} initial={articles} endpoint={endpoint} />
      )}
    </FeedLayout>
  );
}
