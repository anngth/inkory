'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/api';
import Avatar from '@/components/Avatar';
import { apiErrorMessage } from '@/lib/utils';

export default function SettingsPage() {
  const router = useRouter();
  const { user, isLoading, setUser } = useAuthStore();
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [timeoutId, setTimeoutId] = useState<number | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setBio(user.bio || '');
      setAvatar(user.avatar || '');
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [timeoutId]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await api.post('/upload/image', formData);
      setAvatar(response.data.url);
    } catch (error) {
      console.error('Failed to upload avatar:', error);
      setMessage(apiErrorMessage(error, 'Failed to upload avatar'));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await api.put('/users/profile', {
        // only send username when changed (legacy names stay editable)
        ...(username !== user?.username ? { username } : {}),
        bio: bio || undefined,
        avatar, // '' clears the avatar
      });

      setUser(response.data);
      setMessage('Profile updated successfully!');

      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      const newTimeoutId = window.setTimeout(() => {
        router.push(`/profile/${response.data.username}`);
        router.refresh();
      }, 1500);
      setTimeoutId(newTimeoutId);
    } catch (error) {
      console.error('Failed to update profile:', error);
      setMessage(apiErrorMessage(error, 'Failed to update profile'));
    } finally {
      setLoading(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="reading pt-14">
        <div className="skeleton h-10 w-48 mb-10" />
        <div className="skeleton h-20 w-full" />
      </div>
    );
  }

  const ok = message.includes('success');

  return (
    <div className="reading pt-12 pb-24">
      <h1 className="text-[32px] sm:text-[42px] font-bold tracking-[-0.016em] text-ink">Settings</h1>
      <div className="tabs mt-8">
        <span className="tab is-active">Account</span>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-10">
        {message && <div className={`alert ${ok ? 'alert-ok' : 'alert-error'}`}>{message}</div>}

        <section>
          <h2 className="text-sm text-ink mb-4">Photo</h2>
          <div className="flex items-center gap-6">
            <Avatar name={username || user.username} src={avatar} size={80} />
            <div className="space-y-2">
              <div className="flex gap-4 text-sm">
                <label className="link-accent cursor-pointer">
                  {uploading ? 'Uploading…' : 'Update'}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/png, image/jpeg, image/gif"
                    onChange={handleAvatarUpload}
                    disabled={uploading}
                  />
                </label>
                {avatar && (
                  <button type="button" onClick={() => setAvatar('')} className="text-danger">
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[13px] text-ink-2">
                Recommended: square JPG, PNG, or GIF, at most 5MB.
              </p>
            </div>
          </div>
        </section>

        <section>
          <label htmlFor="username" className="field-label">
            Username
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
            maxLength={50}
            pattern={username !== user.username ? '[A-Za-z0-9_]{3,30}' : undefined}
            title="3-30 letters, numbers or underscore"
            className="field"
          />
          <p className="mt-2 text-[13px] text-ink-2 text-right">{username.length}/30</p>
        </section>

        <section>
          <label htmlFor="bio" className="field-label">
            Short bio
          </label>
          <textarea
            id="bio"
            value={bio}
            onChange={e => setBio(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Tell us about yourself..."
            className="field resize-none"
          />
          <p className="mt-2 text-[13px] text-ink-2 text-right">{bio.length}/500</p>
        </section>

        <section>
          <span className="field-label">Email address</span>
          <div className="flex items-center justify-between py-2 border-b border-line-2">
            <input
              type="email"
              value={user.email}
              disabled
              aria-label="Email"
              className="bg-transparent text-ink-2 text-[15px] w-full"
            />
          </div>
          <p className="mt-2 text-[13px] text-ink-2">Email cannot be changed.</p>
        </section>

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={() => router.back()} className="btn btn-outline">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn btn-accent">
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
