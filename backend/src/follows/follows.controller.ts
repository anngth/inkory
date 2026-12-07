import {
  Controller,
  Post,
  Get,
  Param,
  UseGuards,
  Request,
  ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FollowsService } from './follows.service';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('follows')
@Controller('follows')
export class FollowsController {
  constructor(private followsService: FollowsService) {}

  @Post('users/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle follow for a user' })
  async toggle(@Param('userId', ParseUUIDPipe) userId: string, @Request() req) {
    return this.followsService.toggle(userId, req.user.id);
  }

  @Get('users/:userId/followers')
  @ApiOperation({ summary: 'Get user followers' })
  async getFollowers(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.followsService.getFollowers(userId, query.page, query.limit);
  }

  @Get('users/:userId/following')
  @ApiOperation({ summary: 'Get users that a user is following' })
  async getFollowing(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.followsService.getFollowing(userId, query.page, query.limit);
  }

  @Get('users/:userId/check')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check if following a user' })
  async checkFollowing(@Param('userId', ParseUUIDPipe) userId: string, @Request() req) {
    return this.followsService.checkFollowing(userId, req.user.id);
  }
}
