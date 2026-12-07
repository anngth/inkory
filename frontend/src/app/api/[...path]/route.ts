/**
 * Same-origin proxy: /api/* -> NestJS. The browser only talks to the
 * frontend origin, so the auth cookie is first-party and readable by
 * server components. Origin and the client IP are forwarded so the
 * backend's CSRF and rate-limit checks keep working.
 */
import { API_URL, forwardedFor } from '@/lib/server/api';

const FORWARD_REQUEST_HEADERS = ['content-type', 'cookie', 'origin', 'accept', 'user-agent'];
const DROP_RESPONSE_HEADERS = ['content-encoding', 'content-length', 'transfer-encoding', 'connection'];

async function proxy(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const url = new URL(request.url);
  const target = `${API_URL}/${path.map(encodeURIComponent).join('/')}${url.search}`;

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const v = request.headers.get(name);
    if (v) headers.set(name, v);
  }
  const xff = forwardedFor(request.headers);
  if (xff) headers.set('x-forwarded-for', xff);

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: 'manual',
  });

  const out = new Headers();
  upstream.headers.forEach((value, name) => {
    if (name === 'set-cookie' || DROP_RESPONSE_HEADERS.includes(name)) return;
    out.set(name, value);
  });
  for (const cookie of upstream.headers.getSetCookie()) out.append('set-cookie', cookie);

  return new Response(upstream.status === 204 ? null : await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: out,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
