'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Article } from '@/types';
import { formatShortDate } from '@/lib/utils';
import { Hand, MessageCircle, Lock } from 'lucide-react';
import Avatar from '@/components/Avatar';

interface ArticleCardProps {
  article: Article;
  /** Hide the author row (e.g. on the author's own profile). */
  hideAuthor?: boolean;
}

/**
 * Story preview row. The whole card is clickable through a stretched link on
 * the title, so the author/tag links stay real, separately focusable links.
 */
export default function ArticleCard({ article, hideAuthor }: ArticleCardProps) {
  const href = `/article/${article.id}`;
  const claps = article.clapsCount ?? 0;
  const comments = article.commentsCount ?? 0;
  const [coverBroken, setCoverBroken] = useState(false);

  return (
    <article className="story-card py-6 border-b border-line">
      {!hideAuthor && (
        <Link
          href={`/profile/${article.author.username}`}
          className="above inline-flex items-center gap-2 mb-3 text-[13px] text-ink hover:underline"
        >
          <Avatar name={article.author.username} src={article.author.avatar} size={20} />
          {article.author.username}
        </Link>
      )}

      <div className="flex gap-6 sm:gap-14 justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] sm:text-[22px] leading-[1.2] font-bold tracking-[-0.016em] text-ink line-clamp-3">
            <Link href={href} prefetch={false} className="stretched">
              {article.title}
            </Link>
          </h2>
          {article.subtitle && (
            <p className="mt-2 text-[15px] sm:text-base leading-6 text-ink-2 line-clamp-2">
              {article.subtitle}
            </p>
          )}

          <div className="mt-4 flex items-center gap-4 text-[13px] text-ink-2">
            <span>{formatShortDate(article.createdAt)}</span>
            {article.readingTime > 0 && <span>{article.readingTime} min read</span>}
            {claps > 0 && (
              <span className="inline-flex items-center gap-1" title={`${claps} claps`}>
                <Hand size={15} strokeWidth={1.5} />
                {claps}
              </span>
            )}
            {comments > 0 && (
              <span className="inline-flex items-center gap-1" title={`${comments} responses`}>
                <MessageCircle size={15} strokeWidth={1.5} />
                {comments}
              </span>
            )}
            {article.published === false && (
              <span className="inline-flex items-center gap-1 text-ink-2">
                <Lock size={13} strokeWidth={1.5} /> Draft
              </span>
            )}
          </div>
        </div>

        {article.coverImage && !coverBroken && (
          <img
            onError={() => setCoverBroken(true)}
            src={article.coverImage}
            alt=""
            loading="lazy"
            className="w-20 h-[54px] sm:w-[160px] sm:h-[107px] object-cover shrink-0 self-center"
          />
        )}
      </div>
    </article>
  );
}

export function ArticleCardSkeleton() {
  return (
    <div className="py-6 border-b border-line">
      <div className="flex items-center gap-2 mb-3">
        <div className="skeleton w-5 h-5 rounded-full" />
        <div className="skeleton h-3 w-24" />
      </div>
      <div className="skeleton h-6 w-3/4 mb-2" />
      <div className="skeleton h-4 w-full mb-4" />
      <div className="skeleton h-3 w-1/3" />
    </div>
  );
}
