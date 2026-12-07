import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from 'express';
import { User } from '../entities/user.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    const secret = configService.get('JWT_SECRET');

    if (!secret) {
      throw new Error(
        'JWT_SECRET is not defined in environment variables. Cannot initialize JWT strategy.',
      );
    }

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        // Extract from cookie first (preferred)
        (request: Request) => {
          return request?.cookies?.token;
        },
        // Fallback to Authorization header for API clients
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      secretOrKey: secret,
      algorithms: ['HS256'],
      ignoreExpiration: false,
    });
  }

  async validate(payload: { sub: string; email: string; tv?: number }) {
    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        bio: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        tokenVersion: true,
      },
    });

    // Token issued before the last logout -> revoked
    if (!user || (payload.tv ?? 0) !== user.tokenVersion) {
      throw new UnauthorizedException();
    }

    const { tokenVersion: _tv, ...safeUser } = user;
    return safeUser;
  }
}
