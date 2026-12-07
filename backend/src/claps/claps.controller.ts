import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ClapsService } from './claps.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

import { ClapDto } from './dto';

@ApiTags('claps')
@Controller('articles/:articleId/claps')
export class ClapsController {
  constructor(private clapsService: ClapsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Clap for an article' })
  async clap(
    @Param('articleId', ParseUUIDPipe) articleId: string,
    @Request() req,
    @Body() body: ClapDto,
  ) {
    return this.clapsService.clap(articleId, req.user.id, body.count);
  }

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get claps count for an article' })
  async getClapsForArticle(
    @Param('articleId', ParseUUIDPipe) articleId: string,
    @Request() req,
  ) {
    return this.clapsService.getClapsForArticle(articleId, req.user?.id);
  }

  @Get('user')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user claps for an article' })
  async getUserClapForArticle(
    @Param('articleId', ParseUUIDPipe) articleId: string,
    @Request() req,
  ) {
    return this.clapsService.getUserClapForArticle(articleId, req.user.id);
  }
}
