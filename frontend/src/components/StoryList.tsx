'use client';

import { useState } from 'react';
import api from '@/lib/api';
import type { Article, PaginatedResponse } from '@/types';
import ArticleCard from '@/components/ArticleCard';

/**
 * Server-rendered first page of stories + client-side "Show more".
 * `endpoint` is an API path (proxied through /api), e.g. "/articles?tag=react".
 */
export default function StoryList({
  initial,
  endpoint,
  hideAuthor,
}: {
  initial: PaginatedResponse<Article>;
  endpoint: string;
  hideAuthor?: boolean;
}) {
  const [articles, setArticles] = useState(initial.data);
  const [page, setPage] = useState(initial.meta.page);
  const [totalPages, setTotalPages] = useState(initial.meta.totalPages);
  const [loading, setLoading] = useState(false);

  const loadMore = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const sep = endpoint.includes('?') ? '&' : '?';
      const next = page + 1;
      const res = await api.get<PaginatedResponse<Article>>(
        `${endpoint}${sep}page=${next}&limit=${initial.meta.limit}`,
      );
      setArticles(prev => [...prev, ...res.data.data.filter(a => !prev.some(p => p.id === a.id))]);
      setPage(next);
      setTotalPages(res.data.meta.totalPages);
    } catch (error) {
      console.error('Failed to load more stories:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {articles.map(article => (
        <ArticleCard key={article.id} article={article} hideAuthor={hideAuthor} />
      ))}
      {page < totalPages && (
        <div className="py-10 text-center">
          <button onClick={loadMore} disabled={loading} className="btn btn-ghost">
            {loading ? 'Loading…' : 'Show more stories'}
          </button>
        </div>
      )}
    </>
  );
}
