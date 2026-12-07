'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import AuthLayout from '@/components/AuthLayout';
import { apiErrorMessage } from '@/lib/utils';

export default function Login() {
  const router = useRouter();
  const login = useAuthStore(state => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to login. Please check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back."
      subtitle="Sign in to keep reading, writing and following the stories you love."
      footer={
        <>
          No account?{' '}
          <Link href="/register" className="link-accent font-bold">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && <div className="alert alert-error">{error}</div>}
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
            autoComplete="current-password"
            className="field text-center"
            placeholder="••••••••"
          />
        </div>
        <div className="text-center pt-2">
          <button type="submit" disabled={loading} className="btn btn-dark btn-lg w-full max-w-[226px]">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}
