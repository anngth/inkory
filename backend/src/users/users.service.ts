import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { Follow } from '../entities/follow.entity';
import { Article } from '../entities/article.entity';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  // Own profile: counts via SQL subqueries (no loading of every article /
  // follower row). Includes drafts in articlesCount — it's the owner.
  async getProfile(userId: string) {
    const result = await this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.email',
        'user.username',
        'user.bio',
        'user.avatar',
        'user.createdAt',
        'user.updatedAt',
      ])
      .addSelect(
        sq =>
          sq
            .select('COUNT(f.id)', 'count')
            .from(Follow, 'f')
            .where('f.followingId = user.id'),
        'followersCount',
      )
      .addSelect(
        sq =>
          sq
            .select('COUNT(f2.id)', 'count')
            .from(Follow, 'f2')
            .where('f2.followerId = user.id'),
        'followingCount',
      )
      .addSelect(
        sq =>
          sq
            .select('COUNT(a.id)', 'count')
            .from(Article, 'a')
            .where('a.authorId = user.id'),
        'articlesCount',
      )
      .where('user.id = :userId', { userId })
      .getRawAndEntities();

    const user = result.entities[0];
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      ...user,
      followersCount: parseInt(result.raw[0]?.followersCount) || 0,
      followingCount: parseInt(result.raw[0]?.followingCount) || 0,
      articlesCount: parseInt(result.raw[0]?.articlesCount) || 0,
    };
  }

  async updateProfile(userId: string, updateUserDto: UpdateUserDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (updateUserDto.username && updateUserDto.username !== user.username) {
      const taken = await this.userRepository
        .createQueryBuilder('u')
        .where('LOWER(u.username) = LOWER(:username)', {
          username: updateUserDto.username,
        })
        .andWhere('u.id != :id', { id: userId })
        .getCount();
      if (taken) {
        throw new ConflictException('Username is already taken');
      }
    }

    Object.assign(user, updateUserDto);
    await this.userRepository.save(user);

    const { password: _password, tokenVersion: _tokenVersion, ...result } = user;
    return result;
  }

  async getUserByUsername(username: string) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.username',
        'user.bio',
        'user.avatar',
        'user.createdAt',
      ])
      .addSelect(
        subQuery =>
          subQuery
            .select('COUNT(follower.id)', 'count')
            .from(Follow, 'follower')
            .where('follower.followingId = user.id'),
        'followersCount',
      )
      .addSelect(
        subQuery =>
          subQuery
            .select('COUNT(following.id)', 'count')
            .from(Follow, 'following')
            .where('following.followerId = user.id'),
        'followingCount',
      )
      .addSelect(
        subQuery =>
          subQuery
            .select('COUNT(article.id)', 'count')
            .from(Article, 'article')
            .where('article.authorId = user.id')
            .andWhere('article.published = true'),
        'articlesCount',
      )
      .where('user.username = :username', { username })
      .getRawAndEntities();

    if (!user.entities[0]) {
      throw new NotFoundException('User not found');
    }

    return {
      ...user.entities[0],
      followersCount: parseInt(user.raw[0]?.followersCount) || 0,
      followingCount: parseInt(user.raw[0]?.followingCount) || 0,
      articlesCount: parseInt(user.raw[0]?.articlesCount) || 0,
    };
  }
}
