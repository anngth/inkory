import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsBoolean,
  IsArray,
  ArrayMaxSize,
  MaxLength,
  IsUrl,
  ValidateIf,
} from 'class-validator';
import { HTTPS_URL_OPTIONS } from '../../common/validation';
import { ApiProperty } from '@nestjs/swagger';

export class CreateArticleDto {
  @ApiProperty({ example: 'How to Build a Blogging Platform' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title: string;

  @ApiProperty({ example: 'A comprehensive guide', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  subtitle?: string;

  @ApiProperty({ example: '# Introduction\n\nThis is a tutorial...' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(90000)
  content: string;

  @ApiProperty({ example: 'https://example.com/cover.jpg', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(2048)
  // '' clears the cover; anything else must be an absolute https URL
  @ValidateIf(o => o.coverImage !== '')
  @IsUrl(HTTPS_URL_OPTIONS, { message: 'coverImage must be an https URL' })
  coverImage?: string;

  @ApiProperty({ example: true, default: true })
  @IsBoolean()
  @IsOptional()
  published?: boolean;

  @ApiProperty({
    example: ['typescript', 'nestjs'],
    type: [String],
    required: false,
  })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(50, { each: true })
  @IsOptional()
  tags?: string[];
}
