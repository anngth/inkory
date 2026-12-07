import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCommentDto {
  @ApiProperty({ example: 'Great article! Thanks for sharing.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  content: string;
}
