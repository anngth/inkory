import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from './pagination-query.dto';

export class ArticlesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'javascript' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  tag?: string;
}
