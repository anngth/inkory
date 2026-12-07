# Inkory

A full-stack blogging platform for writers and readers: write in Markdown,
publish or keep drafts, clap, comment, bookmark and follow writers. The
reading experience is server-rendered with an editorial, Medium-style layout
(light and dark mode).

[![CI](https://github.com/anngth/inkory/actions/workflows/ci.yml/badge.svg)](https://github.com/anngth/inkory/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

## Features

- Markdown editor with live preview, syntax-highlighted code, cover images
  and topics; drafts visible only to their author
- Server-side rendering + Open Graph metadata for stories, profiles and topics
- Claps (up to 50 per reader), responses, bookmarks ("Library"), follows and a
  personalised feed; search and topic pages
- Security hardening: HttpOnly cookie auth with server-side token revocation,
  rate limiting, CSRF origin checks, strict validation, no email exposure —
  see [docs/security.md](docs/security.md)

## Tech stack

| Part | Stack |
|------|-------|
| Frontend | [vinext](https://github.com/cloudflare/vinext) (Next.js App Router API on Vite 8), React 19, Tailwind CSS 4, Zustand |
| Backend | NestJS 11, TypeORM, PostgreSQL, Passport JWT, `@nestjs/throttler` |
| Uploads | Cloudinary (optional) |

## Quick start

Requirements: **Node.js 22+**, npm, and PostgreSQL 14+ (or Docker).

```bash
# 1. Database (Docker example)
docker run -d --name inkory-postgres -p 127.0.0.1:5432:5432 \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=inkory_db postgres:16-alpine

# 2. Backend – http://localhost:3000 (Swagger at /api in development)
cd backend
npm install
cp .env.example .env        # set DATABASE_PASSWORD and a JWT_SECRET:
                            #   openssl rand -base64 32
npm run start:dev

# 3. Frontend – http://localhost:5173 (new terminal)
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

In development the database schema is created from the entities
automatically; other environments apply the migrations in
`backend/src/migrations` on startup.

## Testing

```bash
cd backend && npm run lint && npm test     # lint + unit tests
cd backend && npm run test:e2e             # API smoke suites (needs a running backend + DB)
cd frontend && npm run lint && npm run build
```

`BASE=http://localhost:5173/api npm run test:e2e` runs the same suites through
the frontend's same-origin API proxy.

## Documentation

- [Setup](docs/setup.md) · [Architecture](docs/architecture.md) ·
  [API](docs/api.md) · [Security](docs/security.md) ·
  [Deployment](docs/deployment.md) · [Troubleshooting](docs/troubleshooting.md)
- Code formatting: `npm run format` in `backend/` or `frontend/` (Prettier)

## Contributing

Contributions are welcome — please read [CONTRIBUTING.md](CONTRIBUTING.md) and
the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues privately as
described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
