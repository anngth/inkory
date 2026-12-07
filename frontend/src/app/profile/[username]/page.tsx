import { cache } from 'react';
import type { Metadata } from 'next';
import { fetchOr404, getSession, serverFetch } from '@/lib/server/api';
import type { Article, PaginatedResponse, User } from '@/types';
import ProfileView from '@/components/ProfileView';

type Props = { params: Promise<{ username: string }> };

const getProfile = cache((username: string) =>
  fetchOr404<User>(`/users/${encodeURIComponent(username)}`),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(decodeURIComponent(username));
  return {
    title: `${profile.username} – Inkory`,
    description: profile.bio || `Stories by ${profile.username} on Inkory.`,
    openGraph: { type: 'profile', title: profile.username, images: profile.avatar ? [profile.avatar] : undefined },
  };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const [profile, user] = await Promise.all([getProfile(decodeURIComponent(username)), getSession()]);
  const [articles, follow] = await Promise.all([
    // the author's own drafts are included when the cookie belongs to them
    serverFetch<PaginatedResponse<Article>>(`/articles/user/${profile.id}?page=1&limit=20`),
    user && user.id !== profile.id
      ? serverFetch<{ following: boolean }>(`/follows/users/${profile.id}/check`).catch(() => ({ following: false }))
      : { following: false },
  ]);

  return <ProfileView key={profile.id} profile={profile} articles={articles} initialFollowing={follow.following} />;
}
