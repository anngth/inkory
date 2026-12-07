# For AI Agents

**Full Documentation:** [docs/index.md](docs/index.md)

## Project Overview

- **Type:** Full-stack blogging platform (Medium-like)
- **Backend:** NestJS 11 + TypeORM + PostgreSQL (Port 3000)
- **Frontend:** vinext (Next.js App Router API on Vite 8) + React 19 + TailwindCSS (Port 5173), SSR via server components; browser calls go through the same-origin `/api` proxy

## Quick Links

- **Setup Guide** → [docs/setup.md](docs/setup.md)
- **Architecture** → [docs/architecture.md](docs/architecture.md)
- **Security** → [docs/security.md](docs/security.md)
- **API Reference** → [docs/api.md](docs/api.md)
- **Deployment** → [docs/deployment.md](docs/deployment.md)

## Open source

- MIT licensed (LICENSE); community files: CONTRIBUTING.md, CODE_OF_CONDUCT.md, SECURITY.md
- CI: .github/workflows/ci.yml (backend lint/build/unit + migrations + API smoke; frontend lint/build)
- Never commit real secrets; .env files are gitignored

## Important Notes

- Security: see docs/security.md (2026-06 + 2026-12 audits; logout revokes tokens via users.tokenVersion)
- Schema changes need a migration in backend/src/migrations (production runs them on startup)
- API smoke tests: `cd backend && npm run test:e2e` (needs running backend + DB)
- Always use explicit field selection for user relations (no password/email exposure)
- Pagination limited to max 50 items
- File uploads validated with magic bytes (5MB limit)
- Use atomic operations for counters
- Use SQL aggregations (SUM/COUNT) not JavaScript

**For detailed information, see [docs/index.md](docs/index.md)**
