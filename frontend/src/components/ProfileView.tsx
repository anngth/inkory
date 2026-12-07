'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import type { Article, PaginatedResponse, User } from '@/types';
import Avatar from '@/components/Avatar';
import StoryList from '@/components/StoryList';

export default function ProfileView({
  profile,
  articles,
  initialFollowing,
}: {
  profile: User;
  articles: PaginatedResponse<Article>;
  initialFollowing: boolean;
}) {
  const router = useRouter();
  const currentUser = useAuthStore(s => s.user);
  const [tab, setTab] = useState<'home' | 'about'>('home');
  const [following, setFollowing] = useState(initialFollowing);
  const [followers, setFollowers] = useState(profile.followersCount || 0);
  const isOwnProfile = currentUser?.id === profile.id;

  const handleFollow = async () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }
    try {
      const r = await api.post(`/follows/users/${profile.id}`);
      setFollowing(r.data.following);
      setFollowers(n => n + (r.data.following ? 1 : -1));
    } catch (error) {
      console.error('Failed to toggle follow:', error);
    }
  };

  const followButton = isOwnProfile ? (
    <Link href="/settings" className="link-accent text-sm">
      Edit profile
    </Link>
  ) : (
    currentUser && (
      <button onClick={handleFollow} className={`btn ${following ? 'btn-ghost' : 'btn-accent'}`}>
        {following ? 'Following' : 'Follow'}
      </button>
    )
  );

  const followerLabel = `${followers} follower${followers === 1 ? '' : 's'}`;

  return (
    <div className="mx-auto max-w-[1192px] px-6 lg:grid lg:grid-cols-[minmax(0,728px)_368px] lg:justify-between">
      <main className="min-w-0 lg:pr-6 pb-20">
        <div className="lg:hidden pt-8 flex items-center gap-4">
          <Avatar name={profile.username} src={profile.avatar} size={56} />
          <div className="min-w-0">
            <p className="text-sm text-ink-2">{followerLabel}</p>
            <div className="mt-2">{followButton}</div>
          </div>
        </div>

        <h1 className="pt-8 lg:pt-14 text-[32px] sm:text-[42px] leading-tight font-bold tracking-[-0.016em] text-ink break-words">
          {profile.username}
        </h1>

        <div className="tabs mt-8 lg:mt-10">
          <button className={`tab ${tab === 'home' ? 'is-active' : ''}`} onClick={() => setTab('home')}>
            Home
          </button>
          <button className={`tab ${tab === 'about' ? 'is-active' : ''}`} onClick={() => setTab('about')}>
            About
          </button>
        </div>

        {tab === 'about' ? (
          <div className="py-10 space-y-6">
            <p className="text-base leading-7 text-ink whitespace-pre-wrap">
              {profile.bio || `${profile.username} hasn't written a bio yet.`}
            </p>
            <div className="flex gap-6 text-sm text-ink-2 pt-6 border-t border-line">
              <span>
                <span className="text-ink">{followers}</span> Followers
              </span>
              <span>
                <span className="text-ink">{profile.followingCount || 0}</span> Following
              </span>
              <span>
                <span className="text-ink">{profile.articlesCount || 0}</span> Stories
              </span>
            </div>
          </div>
        ) : articles.data.length === 0 ? (
          <div className="py-20 text-center">
            <h2 className="font-display text-2xl text-ink">
              {isOwnProfile ? 'You haven’t published yet' : 'No stories yet'}
            </h2>
            <p className="mt-3 text-ink-2">
              {isOwnProfile
                ? 'Your stories will appear here once you write them.'
                : `${profile.username} hasn't published any stories yet.`}
            </p>
            {isOwnProfile && (
              <Link href="/write" className="btn btn-dark mt-6">
                Write a story
              </Link>
            )}
          </div>
        ) : (
          <StoryList initial={articles} endpoint={`/articles/user/${profile.id}`} hideAuthor />
        )}
      </main>

      <aside className="hidden lg:block border-l border-line pl-10 min-h-[calc(100vh-57px)]">
        <div className="sticky top-[57px] pt-10">
          <Avatar name={profile.username} src={profile.avatar} size={88} />
          <h2 className="mt-4 text-base font-medium text-ink break-words">{profile.username}</h2>
          <p className="mt-1 text-base text-ink-2">{followerLabel}</p>
          {profile.bio && <p className="mt-3 text-sm leading-5 text-ink-2">{profile.bio}</p>}
          <div className="mt-6">{followButton}</div>
        </div>
      </aside>
    </div>
  );
}
