import { BadRequestException, Injectable } from '@nestjs/common';
import { findVisibleArticle } from '../common/article-visibility';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clap } from '../entities/clap.entity';
import { Article } from '../entities/article.entity';

@Injectable()
export class ClapsService {
  constructor(
    @InjectRepository(Clap)
    private clapRepository: Repository<Clap>,
    @InjectRepository(Article)
    private articleRepository: Repository<Article>,
  ) {}

  async clap(articleId: string, userId: string, count = 1) {
    const article = await findVisibleArticle(
      this.articleRepository,
      articleId,
      userId,
    );

    if (article.authorId === userId) {
      throw new BadRequestException('You cannot clap for your own story');
    }

    // Atomic upsert: concurrent claps from the same user neither hit the
    // (userId, articleId) unique constraint nor lose increments.
    const rows: Clap[] = await this.clapRepository.query(
      `INSERT INTO claps ("articleId", "userId", count)
       VALUES ($1, $2, LEAST($3::int, 50))
       ON CONFLICT ("userId", "articleId")
       DO UPDATE SET count = LEAST(claps.count + EXCLUDED.count, 50)
       RETURNING *`,
      [articleId, userId, count],
    );
    return rows[0];
  }

  async getClapsForArticle(articleId: string, viewerId?: string) {
    await findVisibleArticle(this.articleRepository, articleId, viewerId);
    const raw = await this.clapRepository
      .createQueryBuilder('clap')
      .select('COALESCE(SUM(clap.count), 0)', 'totalClaps')
      .addSelect('COUNT(clap.id)', 'uniqueUsers')
      .where('clap.articleId = :articleId', { articleId })
      .getRawOne();

    return {
      totalClaps: parseInt(raw?.totalClaps) || 0,
      uniqueUsers: parseInt(raw?.uniqueUsers) || 0,
    };
  }

  async getUserClapForArticle(articleId: string, userId: string) {
    const clap = await this.clapRepository.findOne({
      where: { articleId, userId },
    });

    return clap ? { count: clap.count } : { count: 0 };
  }
}
