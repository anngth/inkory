'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import AuthLayout from '@/components/AuthLayout';
import { apiErrorMessage } from '@/lib/utils';

export default function Register() {
  const router = useRouter();
  const register = useAuthStore(state => state.register);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    try {
      await register(email, password, username);
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to create account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Join Inkory."
      subtitle="Create an account to start sharing your stories."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="link-accent font-bold">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && <div className="alert alert-error">{error}</div>}
        <div>
          <label htmlFor="username" className="field-label text-center">
            Username
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_]{3,30}"
            title="3-30 letters, numbers or underscore"
            autoComplete="username"
            className="field text-center"
            placeholder="johndoe"
          />
        </div>
        <div>
          <label htmlFor="email" className="field-label text-center">
            Your email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="field text-center"
            placeholder="your@email.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="field-label text-center">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength={6}
            maxLength={72}
            autoComplete="new-password"
            className="field text-center"
            placeholder="••••••••"
          />
          <p className="mt-2 text-[13px] text-ink-2 text-center">At least 6 characters</p>
        </div>
        <div className="text-center pt-2">
          <button type="submit" disabled={loading} className="btn btn-dark btn-lg w-full max-w-[226px]">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}
