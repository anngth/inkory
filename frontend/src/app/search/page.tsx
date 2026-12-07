import type { Metadata } from 'next';
import { getSession, getTopics, serverFetch } from '@/lib/server/api';
import type { Article, PaginatedResponse } from '@/types';
import FeedLayout, { EmptyState } from '@/components/FeedLayout';
import ArticleCard from '@/components/ArticleCard';
import SearchForm from '@/components/SearchForm';

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `“${q}” – Search – Inkory` : 'Search – Inkory' };
}

export default async function SearchPage({ searchParams }: Props) {
  const q = ((await searchParams).q || '').trim();
  const [user, topics] = await Promise.all([getSession(), getTopics()]);
  const results = q
    ? await serverFetch<PaginatedResponse<Article>>(
        `/articles/search?q=${encodeURIComponent(q)}&page=1&limit=20`,
      )
    : null;

  return (
    <FeedLayout user={user} topics={topics} tabs={false}>
      <SearchForm key={q} initial={q} />

      {q && (
        <h1 className="pt-10 pb-2 text-[32px] sm:text-[42px] font-bold tracking-[-0.016em] text-ink break-words">
          <span className="text-ink-2">Results for</span> {q}
        </h1>
      )}

      {!results ? (
        <EmptyState title="Search Inkory" body="Find stories by title, subtitle or content." />
      ) : results.data.length === 0 ? (
        <EmptyState title="No stories found" body="Try a different word, or browse a topic instead." />
      ) : (
        <>
          <div className="tabs mt-4">
            <span className="tab is-active">Stories · {results.data.length}</span>
          </div>
          {results.data.map(article => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </>
      )}
    </FeedLayout>
  );
}
