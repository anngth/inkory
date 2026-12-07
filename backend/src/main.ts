import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NextFunction, Request, Response } from 'express';
import * as cookieParser from 'cookie-parser';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  // bodyParser: false -> only JSON bodies are parsed (see useBodyParser below).
  // Form-encoded / text bodies are what a cross-site <form> can send without
  // a CORS preflight, so refusing them closes the classic CSRF vector.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  app.useBodyParser('json', { limit: '200kb' });

  // Behind a reverse proxy (nginx, PaaS) set TRUST_PROXY=1 (number of hops)
  // so rate limiting and req.protocol use the real client IP / scheme.
  if (process.env.TRUST_PROXY) {
    const hops = Number(process.env.TRUST_PROXY);
    app.set('trust proxy', Number.isNaN(hops) ? process.env.TRUST_PROXY : hops);
  }

  const isProduction = process.env.NODE_ENV === 'production';
  // FRONTEND_URL may list several origins: "https://a.example,https://b.example"
  const frontendOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

  // Hide framework fingerprint and add basic hardening headers
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
    if (!_req.path.startsWith('/api')) {
      // JSON API: nothing should ever be rendered or framed from here
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; frame-ancestors 'none'",
      );
    }
    if (isProduction) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains',
      );
    }
    next();
  });

  // CSRF defence in depth: state-changing requests that carry an Origin
  // header must come from the frontend. (Cookies are also SameSite=Lax.)
  app.use((req: Request, res: Response, next: NextFunction) => {
    const unsafe = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const origin = req.headers.origin;
    const selfOrigin = `${req.protocol}://${req.headers.host}`; // e.g. Swagger UI
    if (unsafe && origin && !frontendOrigins.includes(origin) && origin !== selfOrigin) {
      res.status(403).json({ statusCode: 403, message: 'Forbidden origin' });
      return;
    }
    next();
  });

  // Enable cookie parser
  app.use(cookieParser());

  // Enable CORS
  app.enableCors({
    origin: frontendOrigins,
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Enable ClassSerializerInterceptor globally to respect @Exclude() decorators
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  const port = process.env.PORT || 3000;

  // Swagger documentation: never in production; in other environments it is
  // on unless ENABLE_SWAGGER=false.
  const enableSwagger =
    !isProduction && process.env.ENABLE_SWAGGER !== 'false';

  if (enableSwagger) {
    const config = new DocumentBuilder()
      .setTitle('Inkory API')
      .setDescription('API documentation for Inkory blogging platform')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document);
    console.log(`📚 Swagger documentation: http://localhost:${port}/api`);
  }

  await app.listen(port);

  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`🔒 Environment: ${process.env.NODE_ENV || 'development'}`);
}

bootstrap();
