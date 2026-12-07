import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ArticlesService } from './articles.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { ArticlesQueryDto } from '../common/dto/articles-query.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { SearchQueryDto } from '../common/dto/search-query.dto';

@ApiTags('articles')
@Controller('articles')
export class ArticlesController {
  constructor(private articlesService: ArticlesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new article' })
  async create(@Request() req, @Body() createArticleDto: CreateArticleDto) {
    return this.articlesService.create(req.user.id, createArticleDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all published articles' })
  async findAll(@Query() query: ArticlesQueryDto) {
    return this.articlesService.findAll(query.page, query.limit, query.tag);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search articles' })
  async search(@Query() query: SearchQueryDto) {
    return this.articlesService.search(query.q, query.page, query.limit);
  }

  @Get('feed')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get personalized feed from followed users' })
  async getFeed(@Request() req, @Query() query: PaginationQueryDto) {
    return this.articlesService.getFeed(req.user.id, query.page, query.limit);
  }

  @Get('user/:userId')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Get articles by user (drafts only visible to the author)',
  })
  async getUserArticles(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: PaginationQueryDto,
    @Request() req,
  ) {
    return this.articlesService.getUserArticles(
      userId,
      query.page,
      query.limit,
      req.user?.id,
    );
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get article by ID (drafts only for the author)' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req,
    // ?noView=1: read without counting a view (editor, metadata, previews)
    @Query('noView') noView?: string,
  ) {
    return this.articlesService.findOne(id, req.user?.id, noView !== '1');
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update article' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req,
    @Body() updateArticleDto: UpdateArticleDto,
  ) {
    return this.articlesService.update(id, req.user.id, updateArticleDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete article' })
  async remove(@Param('id', ParseUUIDPipe) id: string, @Request() req) {
    return this.articlesService.remove(id, req.user.id);
  }
}
