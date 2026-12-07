import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/server/api';
import RegisterScreen from '@/screens/Register';

export const metadata: Metadata = { title: 'Create account – Inkory' };

export default async function RegisterPage() {
  if (await getSession()) redirect('/');
  return <RegisterScreen />;
}
