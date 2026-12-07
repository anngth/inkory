import {
  Controller,
  Post,
  Get,
  Param,
  Query,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { BookmarksService } from './bookmarks.service';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('bookmarks')
@Controller('bookmarks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BookmarksController {
  constructor(private bookmarksService: BookmarksService) {}

  @Post('articles/:articleId')
  @ApiOperation({ summary: 'Toggle bookmark for an article' })
  async toggle(@Param('articleId', ParseUUIDPipe) articleId: string, @Request() req) {
    return this.bookmarksService.toggle(articleId, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get user bookmarks' })
  async getUserBookmarks(
    @Request() req,
    @Query() query: PaginationQueryDto,
  ) {
    return this.bookmarksService.getUserBookmarks(
      req.user.id,
      query.page,
      query.limit,
    );
  }

  @Get('articles/:articleId/check')
  @ApiOperation({ summary: 'Check if article is bookmarked' })
  async checkBookmark(@Param('articleId', ParseUUIDPipe) articleId: string, @Request() req) {
    return this.bookmarksService.checkBookmark(articleId, req.user.id);
  }
}
