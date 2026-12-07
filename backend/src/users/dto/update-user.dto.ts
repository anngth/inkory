import {
  IsOptional,
  IsString,
  MaxLength,
  Matches,
  IsNotIn,
  IsUrl,
  ValidateIf,
} from 'class-validator';
import {
  HTTPS_URL_OPTIONS,
  RESERVED_USERNAMES,
  USERNAME_MESSAGE,
  USERNAME_PATTERN,
} from '../../common/validation';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiProperty({ example: 'johndoe', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Matches(USERNAME_PATTERN, { message: USERNAME_MESSAGE })
  @IsNotIn(RESERVED_USERNAMES, { message: 'This username is reserved' })
  username?: string;

  @ApiProperty({ example: 'Software developer and writer', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiProperty({ example: 'https://example.com/avatar.jpg', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  // '' clears the avatar; anything else must be an absolute https URL
  @ValidateIf(o => o.avatar !== '')
  @IsUrl(HTTPS_URL_OPTIONS, { message: 'avatar must be an https URL' })
  avatar?: string;
}
