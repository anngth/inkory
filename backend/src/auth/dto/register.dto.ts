import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  IsNotIn,
} from 'class-validator';
import {
  NormalizeEmail,
  RESERVED_USERNAMES,
  USERNAME_MESSAGE,
  USERNAME_PATTERN,
} from '../../common/validation';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'john@example.com' })
  @NormalizeEmail()
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(72)
  password: string;

  @ApiProperty({ example: 'johndoe' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Matches(USERNAME_PATTERN, { message: USERNAME_MESSAGE })
  @IsNotIn(RESERVED_USERNAMES, { message: 'This username is reserved' })
  username: string;
}
