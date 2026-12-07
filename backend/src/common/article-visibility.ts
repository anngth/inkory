import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Article } from '../entities/article.entity';

/**
 * Load an article the viewer is allowed to see/interact with.
 * Drafts behave as non-existent (404) for everyone except their author.
 */
export async function findVisibleArticle(
  repo: Repository<Article>,
  articleId: string,
  viewerId?: string | null,
): Promise<Article> {
  const article = await repo.findOne({ where: { id: articleId } });
  if (!article || (!article.published && article.authorId !== viewerId)) {
    throw new NotFoundException('Article not found');
  }
  return article;
}

/** Public user fields that are safe to embed in any response. */
export const PUBLIC_USER_FIELDS = ['id', 'username', 'avatar', 'bio'] as const;
