import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ArticlesModule } from './articles/articles.module';
import { CommentsModule } from './comments/comments.module';
import { ClapsModule } from './claps/claps.module';
import { BookmarksModule } from './bookmarks/bookmarks.module';
import { FollowsModule } from './follows/follows.module';
import { TagsModule } from './tags/tags.module';
import { UploadModule } from './upload/upload.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DATABASE_HOST'),
        port: configService.get('DATABASE_PORT'),
        username: configService.get('DATABASE_USER'),
        password: configService.get('DATABASE_PASSWORD'),
        database: configService.get('DATABASE_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        // Development: schema follows the entities automatically.
        // Everywhere else: versioned migrations, applied on startup
        // (set DB_MIGRATIONS_RUN=false to run them manually instead).
        synchronize: configService.get('NODE_ENV') === 'development',
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
        migrationsRun:
          configService.get('NODE_ENV') !== 'development' &&
          configService.get('DB_MIGRATIONS_RUN') !== 'false',
        // Full query logging prints parameters (emails, password hashes);
        // log only problems unless explicitly asked for.
        logging:
          configService.get('TYPEORM_LOGGING') === 'true'
            ? true
            : ['error', 'warn'],
      }),
      inject: [ConfigService],
    }),
    // Global rate limit per client IP; auth routes use a stricter limit.
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'default',
          ttl: 60_000,
          limit: parseInt(process.env.THROTTLE_LIMIT || '300', 10),
        },
      ],
      errorMessage: 'Too many attempts. Please wait a minute and try again.',
    }),
    AuthModule,
    UsersModule,
    ArticlesModule,
    CommentsModule,
    ClapsModule,
    BookmarksModule,
    FollowsModule,
    TagsModule,
    UploadModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
