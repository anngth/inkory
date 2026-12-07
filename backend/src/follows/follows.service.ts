import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Follow } from '../entities/follow.entity';
import { User } from '../entities/user.entity';

@Injectable()
export class FollowsService {
  constructor(
    @InjectRepository(Follow)
    private followRepository: Repository<Follow>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async toggle(followingId: string, followerId: string) {
    if (followingId === followerId) {
      throw new BadRequestException('You cannot follow yourself');
    }

    const userToFollow = await this.userRepository.findOne({
      where: { id: followingId },
    });

    if (!userToFollow) {
      throw new NotFoundException('User not found');
    }

    // Atomic toggle: concurrent requests (double-click) must not hit the
    // (followerId, followingId) unique constraint.
    const removed = await this.followRepository.delete({
      followerId,
      followingId,
    });
    if (removed.affected) {
      return { following: false, message: 'Unfollowed successfully' };
    }

    await this.followRepository
      .createQueryBuilder()
      .insert()
      .values({ followerId, followingId })
      .orIgnore()
      .execute();
    return { following: true, message: 'Followed successfully' };
  }

  // Only public fields (never email); paginated.
  async getFollowers(userId: string, page = 1, limit = 20) {
    return this.listUsers('followingId', 'followerId', userId, page, limit);
  }

  async getFollowing(userId: string, page = 1, limit = 20) {
    return this.listUsers('followerId', 'followingId', userId, page, limit);
  }

  private async listUsers(
    matchColumn: 'followerId' | 'followingId',
    joinColumn: 'followerId' | 'followingId',
    userId: string,
    page: number,
    limit: number,
  ) {
    const [rows, total] = await this.userRepository
      .createQueryBuilder('user')
      .select(['user.id', 'user.username', 'user.avatar', 'user.bio'])
      .innerJoin(Follow, 'follow', `follow."${joinColumn}" = user.id`)
      .where(`follow."${matchColumn}" = :userId`, { userId })
      .orderBy('follow.createdAt', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getManyAndCount();

    return {
      data: rows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async checkFollowing(followingId: string, followerId: string) {
    const follow = await this.followRepository.findOne({
      where: { followerId, followingId },
    });

    return { following: !!follow };
  }
}
