import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Article } from '../entities/article.entity';
import { Tag } from '../entities/tag.entity';
import { Comment } from '../entities/comment.entity';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

export const escapeLike =(value: string) => value.replace(/[\\%_]/g, '\\$&');

/**
 * Raw rows are one per article x tag (because of the tags join), so they do
 * not line up with entities by index. Look the count up by article id instead.
 */
const withClapsCount = (result: {
  entities: Article[];
  raw: Array<Record<string, unknown>>;
}) => {
  const lookup = new Map<string, number>();
  for (const row of result.raw) {
    const id = row.article_id as string | undefined;
    if (id && !lookup.has(id)) {
      lookup.set(id, parseInt(String(row.clapsCount)) || 0);
    }
  }
  return result.entities.map(article => ({
    ...article,
    clapsCount: lookup.get(article.id) || 0,
  }));
};

@Injectable()
export class ArticlesService {
  constructor(
    @InjectRepository(Article)
    private articleRepository: Repository<Article>,
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
  ) {}

  async create(userId: string, createArticleDto: CreateArticleDto) {
    const { tags: tagNames, ...articleData } = createArticleDto;

    // Calculate reading time (average 200 words per minute)
    const wordCount = articleData.content.split(/\s+/).length;
    const readingTime = Math.ceil(wordCount / 200);

    const article = this.articleRepository.create({
      ...articleData,
      authorId: userId,
      readingTime,
    });

    // Handle tags
    if (tagNames && tagNames.length > 0) {
      const tags = await Promise.all(
        tagNames.map(async tagName => {
          let tag = await this.tagRepository.findOne({
            where: { name: tagName.toLowerCase() },
          });

          if (!tag) {
            tag = this.tagRepository.create({ name: tagName.toLowerCase() });
            await this.tagRepository.save(tag);
          }

          return tag;
        }),
      );

      article.tags = tags;
    }

    return this.articleRepository.save(article);
  }

  async findAll(page = 1, limit = 10, tag?: string) {
    const skip = (page - 1) * limit;

    const queryBuilder = this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.author', 'author')
      .addSelect([
        'author.id',
        'author.username',
        'author.avatar',
        'author.bio',
      ])
      .leftJoinAndSelect('article.tags', 'tags')
      .leftJoin('article.claps', 'claps')
      .addSelect('COALESCE(SUM(claps.count), 0)', 'clapsCount')
      .where('article.published = :published', { published: true })
      .groupBy('article.id')
      .addGroupBy('author.id')
      .addGroupBy('tags.id')
      .orderBy('article.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    // Filter via subquery so the joined tags (shown on cards) are not reduced
    // to only the filtered tag.
    if (tag) {
      queryBuilder.andWhere(
        'article.id IN (SELECT at."articleId" FROM article_tags at INNER JOIN tags t ON t.id = at."tagId" WHERE t.name = :tag)',
        { tag: tag.toLowerCase() },
      );
    }

    const articles = await queryBuilder.getRawAndEntities();

    // Get total count separately (without groupBy)
    const countQuery = this.articleRepository
      .createQueryBuilder('article')
      .where('article.published = :published', { published: true });

    if (tag) {
      countQuery.andWhere(
        'article.id IN (SELECT at."articleId" FROM article_tags at INNER JOIN tags t ON t.id = at."tagId" WHERE t.name = :tag)',
        { tag: tag.toLowerCase() },
      );
    }

    const total = await countQuery.getCount();

    // Map clapsCount from raw results to entities
    const data = withClapsCount(articles);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, viewerId?: string, countView = true) {
    const article = await this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.author', 'author')
      .addSelect([
        'author.id',
        'author.username',
        'author.avatar',
        'author.bio',
      ])
      .leftJoinAndSelect('article.tags', 'tags')
      .leftJoin('article.claps', 'claps')
      .addSelect('COALESCE(SUM(claps.count), 0)', 'clapsCount')
      .addSelect(
        subQuery =>
          subQuery
            .select('COUNT(comment.id)', 'count')
            .from(Comment, 'comment')
            .where('comment.articleId = article.id'),
        'commentsCount',
      )
      .where('article.id = :id', { id })
      .groupBy('article.id')
      .addGroupBy('author.id')
      .addGroupBy('tags.id')
      .getRawAndEntities();

    const found = article.entities[0];
    // Drafts are only visible to their author
    if (!found || (!found.published && found.authorId !== viewerId)) {
      throw new NotFoundException('Article not found');
    }

    // Increment view count atomically
    if (countView) {
      await this.articleRepository.increment({ id }, 'viewCount', 1);
    }

    return {
      ...article.entities[0],
      clapsCount: parseInt(article.raw[0]?.clapsCount) || 0,
      commentsCount: parseInt(article.raw[0]?.commentsCount) || 0,
    };
  }

  async update(id: string, userId: string, updateArticleDto: UpdateArticleDto) {
    const article = await this.articleRepository.findOne({
      where: { id },
      relations: {
        tags: true,
      },
    });

    if (!article) {
      throw new NotFoundException('Article not found');
    }

    if (article.authorId !== userId) {
      throw new ForbiddenException('You can only update your own articles');
    }

    const { tags: tagNames, ...articleData } = updateArticleDto;

    // Update reading time if content changed
    if (articleData.content) {
      const wordCount = articleData.content.split(/\s+/).length;
      articleData['readingTime'] = Math.ceil(wordCount / 200);
    }

    Object.assign(article, articleData);

    // Handle tags update
    if (tagNames) {
      const tags = await Promise.all(
        tagNames.map(async tagName => {
          let tag = await this.tagRepository.findOne({
            where: { name: tagName.toLowerCase() },
          });

          if (!tag) {
            tag = this.tagRepository.create({ name: tagName.toLowerCase() });
            await this.tagRepository.save(tag);
          }

          return tag;
        }),
      );

      article.tags = tags;
    }

    return this.articleRepository.save(article);
  }

  async remove(id: string, userId: string) {
    const article = await this.articleRepository.findOne({
      where: { id },
    });

    if (!article) {
      throw new NotFoundException('Article not found');
    }

    if (article.authorId !== userId) {
      throw new ForbiddenException('You can only delete your own articles');
    }

    await this.articleRepository.remove(article);

    return { message: 'Article deleted successfully' };
  }

  async getUserArticles(
    userId: string,
    page = 1,
    limit = 10,
    viewerId?: string,
  ) {
    // Drafts are only listed for the author themself
    const includeDrafts = viewerId === userId;

    const skip = (page - 1) * limit;

    const queryBuilder = this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.author', 'author')
      .addSelect([
        'author.id',
        'author.username',
        'author.avatar',
        'author.bio',
      ])
      .leftJoinAndSelect('article.tags', 'tags')
      .leftJoin('article.claps', 'claps')
      .addSelect('COALESCE(SUM(claps.count), 0)', 'clapsCount')
      .where('article.authorId = :userId', { userId })
      .andWhere(includeDrafts ? '1=1' : 'article.published = true')
      .groupBy('article.id')
      .addGroupBy('author.id')
      .addGroupBy('tags.id')
      .orderBy('article.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const articles = await queryBuilder.getRawAndEntities();

    const total = await this.articleRepository.count({
      where: includeDrafts
        ? { authorId: userId }
        : { authorId: userId, published: true },
    });

    const data = withClapsCount(articles);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async search(query: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const queryBuilder = this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.author', 'author')
      .addSelect([
        'author.id',
        'author.username',
        'author.avatar',
        'author.bio',
      ])
      .leftJoinAndSelect('article.tags', 'tags')
      .leftJoin('article.claps', 'claps')
      .addSelect('COALESCE(SUM(claps.count), 0)', 'clapsCount')
      .where('article.published = :published', { published: true })
      .andWhere(
        '(article.title ILIKE :query OR article.subtitle ILIKE :query OR article.content ILIKE :query)',
        { query: `%${escapeLike(query)}%` },
      )
      .groupBy('article.id')
      .addGroupBy('author.id')
      .addGroupBy('tags.id')
      .orderBy('article.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const articles = await queryBuilder.getRawAndEntities();

    const countQuery = this.articleRepository
      .createQueryBuilder('article')
      .where('article.published = :published', { published: true })
      .andWhere(
        '(article.title ILIKE :query OR article.subtitle ILIKE :query OR article.content ILIKE :query)',
        { query: `%${escapeLike(query)}%` },
      );

    const total = await countQuery.getCount();

    const data = withClapsCount(articles);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getFeed(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const queryBuilder = this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.author', 'author')
      .addSelect([
        'author.id',
        'author.username',
        'author.avatar',
        'author.bio',
      ])
      .leftJoinAndSelect('article.tags', 'tags')
      .leftJoin('article.claps', 'claps')
      .addSelect('COALESCE(SUM(claps.count), 0)', 'clapsCount')
      .leftJoin('author.followers', 'follow')
      .where('follow.followerId = :userId', { userId })
      .andWhere('article.published = :published', { published: true })
      .groupBy('article.id')
      .addGroupBy('author.id')
      .addGroupBy('tags.id')
      .orderBy('article.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const articles = await queryBuilder.getRawAndEntities();

    const countQuery = this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.author', 'author')
      .leftJoin('author.followers', 'follow')
      .where('follow.followerId = :userId', { userId })
      .andWhere('article.published = :published', { published: true });

    const total = await countQuery.getCount();

    const data = withClapsCount(articles);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
