import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/server/api';
import LoginScreen from '@/screens/Login';

export const metadata: Metadata = { title: 'Sign in – Inkory' };

export default async function LoginPage() {
  if (await getSession()) redirect('/');
  return <LoginScreen />;
}
