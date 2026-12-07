import { Injectable } from '@nestjs/common';
import { findVisibleArticle } from '../common/article-visibility';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bookmark } from '../entities/bookmark.entity';
import { Article } from '../entities/article.entity';

@Injectable()
export class BookmarksService {
  constructor(
    @InjectRepository(Bookmark)
    private bookmarkRepository: Repository<Bookmark>,
    @InjectRepository(Article)
    private articleRepository: Repository<Article>,
  ) {}

  async toggle(articleId: string, userId: string) {
    await findVisibleArticle(this.articleRepository, articleId, userId);

    // Atomic toggle: concurrent requests (double-click) must not hit the
    // (userId, articleId) unique constraint.
    const removed = await this.bookmarkRepository.delete({ articleId, userId });
    if (removed.affected) {
      return { bookmarked: false, message: 'Bookmark removed' };
    }

    await this.bookmarkRepository
      .createQueryBuilder()
      .insert()
      .values({ articleId, userId })
      .orIgnore()
      .execute();
    return { bookmarked: true, message: 'Article bookmarked' };
  }

  async getUserBookmarks(userId: string, page = 1, limit = 10) {
    // Explicit field selection: never expose the author's email/password.
    // Bookmarked articles that were turned back into drafts are hidden.
    const [bookmarks, total] = await this.bookmarkRepository
      .createQueryBuilder('bookmark')
      .innerJoinAndSelect(
        'bookmark.article',
        'article',
        'article.published = :published',
        { published: true },
      )
      .leftJoin('article.author', 'author')
      .addSelect(['author.id', 'author.username', 'author.avatar', 'author.bio'])
      .leftJoinAndSelect('article.tags', 'tags')
      .where('bookmark.userId = :userId', { userId })
      .orderBy('bookmark.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: bookmarks.map(bookmark => bookmark.article),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async checkBookmark(articleId: string, userId: string) {
    const bookmark = await this.bookmarkRepository.findOne({
      where: { articleId, userId },
    });

    return { bookmarked: !!bookmark };
  }
}
