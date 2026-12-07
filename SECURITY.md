# Security Policy

## Supported versions

Only the latest commit on `main` receives security fixes.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Report privately through GitHub:
**Security → Advisories → Report a vulnerability**
(<https://github.com/anngth/inkory/security/advisories/new>).

Include, if you can:

- affected endpoint, page or file
- steps to reproduce or a proof of concept
- impact (what an attacker can read, change or take over)

You can expect an acknowledgement within a few days. Once a fix is released,
the advisory is published with credit to the reporter unless you prefer to
stay anonymous.

## Scope notes

- Run the app only with your own secrets: generate `JWT_SECRET` with
  `openssl rand -base64 32`; the values in `.env.example` and
  `docker-compose.yml` are development placeholders.
- Deployment hardening (reverse proxy, `TRUST_PROXY`, `FRONTEND_URL`,
  migrations) is described in [docs/deployment.md](docs/deployment.md), and
  the security model in [docs/security.md](docs/security.md).
