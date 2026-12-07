import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../entities/comment.entity';
import { Article } from '../entities/article.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { findVisibleArticle } from '../common/article-visibility';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private commentRepository: Repository<Comment>,
    @InjectRepository(Article)
    private articleRepository: Repository<Article>,
  ) {}

  async create(
    articleId: string,
    userId: string,
    createCommentDto: CreateCommentDto,
  ) {
    await findVisibleArticle(this.articleRepository, articleId, userId);

    const comment = this.commentRepository.create({
      ...createCommentDto,
      articleId,
      authorId: userId,
    });

    return this.commentRepository.save(comment);
  }

  async findByArticle(
    articleId: string,
    page = 1,
    limit = 20,
    viewerId?: string,
  ) {
    await findVisibleArticle(this.articleRepository, articleId, viewerId);
    const skip = (page - 1) * limit;

    const [items, total] = await this.commentRepository
      .createQueryBuilder('comment')
      .leftJoin('comment.author', 'author')
      .addSelect([
        'author.id',
        'author.username',
        'author.avatar',
        'author.bio',
      ])
      .where('comment.articleId = :articleId', { articleId })
      .orderBy('comment.createdAt', 'DESC')
      .take(limit)
      .skip(skip)
      .getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async remove(id: string, userId: string) {
    const comment = await this.commentRepository.findOne({
      where: { id },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.authorId !== userId) {
      throw new NotFoundException('Comment not found');
    }

    await this.commentRepository.remove(comment);

    return { message: 'Comment deleted successfully' };
  }
}
