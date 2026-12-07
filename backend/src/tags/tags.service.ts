import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from '../entities/tag.entity';
import { Article } from '../entities/article.entity';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
    @InjectRepository(Article)
    private articleRepository: Repository<Article>,
  ) {}

  // Tags used only on drafts are not listed (they would leak draft topics).
  async findAll() {
    const tags = await this.tagRepository
      .createQueryBuilder('tag')
      .innerJoin('tag.articles', 'article', 'article.published = true')
      .select(['tag.id', 'tag.name', 'tag.createdAt'])
      .addSelect('COUNT(DISTINCT article.id)', 'articlesCount')
      .groupBy('tag.id')
      .orderBy('tag.name', 'ASC')
      .getRawAndEntities();

    const counts = new Map<string, number>(
      tags.raw.map(r => [r.tag_id, parseInt(r.articlesCount) || 0]),
    );
    return tags.entities.map(tag => ({
      ...tag,
      articlesCount: counts.get(tag.id) || 0,
    }));
  }

  async findPopular(limit = 10) {
    // Clamp limit to max 50
    const safeLimit = Math.min(Math.max(limit, 1), 50);

    return this.tagRepository
      .createQueryBuilder('tag')
      .innerJoin('tag.articles', 'article', 'article.published = true')
      .addSelect('COUNT(article.id)', 'articleCount')
      .groupBy('tag.id')
      .orderBy('articleCount', 'DESC')
      .limit(safeLimit)
      .getMany();
  }

  async findOne(name: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const tag = await this.tagRepository.findOne({
      where: { name: name.toLowerCase() },
    });

    if (!tag) {
      return null;
    }

    // Step 1: Get paginated distinct article IDs
    const articleIdsQuery = this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.tags', 'tag')
      .where('tag.id = :tagId', { tagId: tag.id })
      .andWhere('article.published = :published', { published: true })
      // createdAt must be selected because of DISTINCT + ORDER BY; use
      // offset/limit since skip/take are ignored by getRawMany with joins.
      .select(['article.id', 'article.createdAt'])
      .distinct(true)
      .orderBy('article.createdAt', 'DESC')
      .offset(skip)
      .limit(limit);

    const articleIdsResult = await articleIdsQuery.getRawMany();
    const articleIds = articleIdsResult.map(row => row.article_id);

    // Get total count using the same base filter
    const total = await this.articleRepository
      .createQueryBuilder('article')
      .leftJoin('article.tags', 'tag')
      .where('tag.id = :tagId', { tagId: tag.id })
      .andWhere('article.published = :published', { published: true })
      .getCount();

    // If no articles found, return early
    if (articleIds.length === 0) {
      return {
        ...tag,
        articles: [],
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    // Step 2: Fetch full article data with aggregated relations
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
      .where('article.id IN (:...ids)', { ids: articleIds })
      .groupBy('article.id')
      .addGroupBy('author.id')
      .addGroupBy('tags.id')
      .orderBy('article.createdAt', 'DESC');

    const articlesResult = await queryBuilder.getRawAndEntities();

    // Build a lookup map from raw results keyed by article ID
    // Raw results contain one row per article×tag combination due to groupBy
    const clapsLookup = new Map<string, number>();
    articlesResult.raw.forEach(row => {
      const articleId = row.article_id;
      if (articleId && !clapsLookup.has(articleId)) {
        clapsLookup.set(articleId, parseInt(row.clapsCount) || 0);
      }
    });

    // Map clapsCount using the lookup instead of raw array index
    const articles = articlesResult.entities.map(article => ({
      ...article,
      clapsCount: clapsLookup.get(article.id) || 0,
    }));

    return {
      ...tag,
      articles,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
