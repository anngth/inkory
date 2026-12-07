/**
 * Server-side access to the NestJS API (server components, route handlers).
 * Never import this from a 'use client' module.
 */
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { User } from '@/types';

export const API_URL = process.env.API_URL || 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(`API ${status}`);
  }
}

/** Client IP chain to forward so backend rate limiting sees the real user. */
export function forwardedFor(h: Headers): string | undefined {
  // Set by the edge/reverse proxy in front of the frontend server. Without
  // one there is no client IP to forward (Request has no socket address).
  return (
    h.get('cf-connecting-ip') ||
    h.get('x-real-ip') ||
    h.get('x-forwarded-for') ||
    undefined
  );
}

/**
 * GET/POST to the API with the visitor's auth cookie and client IP.
 * Throws ApiError for non-2xx responses.
 */
export async function serverFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const jar = await cookies();
  const h = await headers();
  const token = jar.get('token')?.value;
  const xff = forwardedFor(h);

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(token ? { Cookie: `token=${token}` } : {}),
      ...(xff ? { 'X-Forwarded-For': xff } : {}),
      ...(init.headers || {}),
    },
  });

  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

/** Like serverFetch, but a 404 renders the not-found page. */
export async function fetchOr404<T>(path: string): Promise<T> {
  try {
    return await serverFetch<T>(path);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

/** Current user from the auth cookie (deduplicated per request). */
export const getSession = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  if (!jar.get('token')) return null;
  try {
    return await serverFetch<User>('/auth/me');
  } catch {
    return null;
  }
});

/** Popular topics for tabs/sidebar; an API hiccup should not break the page. */
export const getTopics = cache(async () => {
  try {
    return await serverFetch<import('@/types').Tag[]>('/tags/popular?limit=10');
  } catch {
    return [];
  }
});

/** Send anonymous visitors to sign-in; returns the user otherwise. */
export async function requireUser(): Promise<User> {
  const user = await getSession();
  if (!user) {
    const { redirect } = await import('next/navigation');
    redirect('/login');
  }
  return user as User;
}
