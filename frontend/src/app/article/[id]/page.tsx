import { cache } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Lock } from 'lucide-react';
import { fetchOr404, getSession, serverFetch } from '@/lib/server/api';
import type { Article, Comment } from '@/types';
import { formatShortDate } from '@/lib/utils';
import Avatar from '@/components/Avatar';
import MarkdownBody from '@/components/MarkdownBody';
import {
  ActionBar,
  ArticleProvider,
  AuthorActions,
  FollowButton,
  Responses,
} from '@/components/article/ArticleClient';

type Props = { params: Promise<{ id: string }> };

// One API read per request (shared by generateMetadata and the page);
// this read is the one that counts the view.
const getArticle = cache((id: string) => fetchOr404<Article>(`/articles/${id}`));

const safe = async <T,>(p: Promise<T>, fallback: T) => {
  try {
    return await p;
  } catch {
    return fallback;
  }
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const article = await getArticle(id);
  const description = article.subtitle || article.content.slice(0, 160).replace(/\s+/g, ' ');
  return {
    title: `${article.title} – ${article.author.username} – Inkory`,
    description,
    openGraph: {
      type: 'article',
      title: article.title,
      description,
      images: article.coverImage ? [article.coverImage] : undefined,
    },
    // drafts must never be indexed
    robots: article.published ? undefined : { index: false, follow: false },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { id } = await params;
  const [article, user] = await Promise.all([getArticle(id), getSession()]);
  const author = article.author;
  const isAuthor = user?.id === article.authorId;

  const [comments, userClaps, bookmark, follow] = await Promise.all([
    safe(
      serverFetch<{ items: Comment[]; total: number }>(`/articles/${id}/comments?limit=50`),
      { items: [], total: 0 },
    ),
    user ? safe(serverFetch<{ count: number }>(`/articles/${id}/claps/user`), { count: 0 }) : { count: 0 },
    user
      ? safe(serverFetch<{ bookmarked: boolean }>(`/bookmarks/articles/${id}/check`), { bookmarked: false })
      : { bookmarked: false },
    user && !isAuthor
      ? safe(serverFetch<{ following: boolean }>(`/follows/users/${article.authorId}/check`), { following: false })
      : { following: false },
  ]);

  return (
    <div className="pb-24">
      <ArticleProvider
        articleId={article.id}
        authorId={article.authorId}
        initial={{
          totalClaps: article.clapsCount ?? 0,
          userClaps: userClaps.count,
          bookmarked: bookmark.bookmarked,
          following: follow.following,
          commentsTotal: comments.total,
        }}
      >
        <article className="reading">
          {!article.published && (
            <div className="mt-8 flex items-center gap-2 text-[13px] text-ink-2 bg-soft rounded px-3 py-2">
              <Lock size={14} strokeWidth={1.5} />
              Draft — only you can see this story.
            </div>
          )}

          <h1 className="mt-12 sm:mt-14 text-[32px] leading-[40px] sm:text-[42px] sm:leading-[52px] font-bold tracking-[-0.011em] text-ink break-words">
            {article.title}
          </h1>
          {article.subtitle && (
            <p className="mt-3 text-[20px] leading-[28px] sm:text-[22px] text-ink-2">
              {article.subtitle}
            </p>
          )}

          {/* Byline */}
          <div className="mt-8 mb-8 flex items-center gap-3">
            <Link href={`/profile/${author.username}`} className="shrink-0">
              <Avatar name={author.username} src={author.avatar} size={44} />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-base">
                <Link
                  href={`/profile/${author.username}`}
                  className="text-ink hover:underline truncate"
                >
                  {author.username}
                </Link>
                <FollowButton variant="link" />
              </div>
              <div className="text-sm text-ink-2 mt-0.5">
                {article.readingTime} min read · {formatShortDate(article.createdAt)}
              </div>
            </div>
            <AuthorActions />
          </div>

          <ActionBar />

          {article.coverImage && (
            <figure className="mt-10 -mx-6 sm:mx-0">
              <img src={article.coverImage} alt="" className="w-full" />
            </figure>
          )}

          <div className="mt-10">
            <MarkdownBody content={article.content} />
          </div>

          {article.tags && article.tags.length > 0 && (
            <div className="mt-12 flex gap-2 flex-wrap">
              {article.tags.map(tag => (
                <Link key={tag.id} href={`/tag/${encodeURIComponent(tag.name)}`} className="chip">
                  {tag.name}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-10">
            <ActionBar />
          </div>

          {/* Author card */}
          <section className="mt-12 py-8 border-b border-line">
            <Link href={`/profile/${author.username}`}>
              <Avatar name={author.username} src={author.avatar} size={64} />
            </Link>
            <div className="mt-4 flex items-start justify-between gap-6">
              <div className="min-w-0">
                <h2 className="text-2xl font-medium tracking-[-0.016em] text-ink">
                  <Link href={`/profile/${author.username}`}>Written by {author.username}</Link>
                </h2>
                {author.bio && <p className="mt-2 text-sm text-ink-2 leading-5">{author.bio}</p>}
              </div>
              <FollowButton variant="button" />
            </div>
          </section>

          <Responses initial={comments.items} />
        </article>
      </ArticleProvider>
    </div>
  );
}
