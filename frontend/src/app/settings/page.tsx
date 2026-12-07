import type { Metadata } from 'next';
import { requireUser } from '@/lib/server/api';
import SettingsScreen from '@/screens/Settings';

export const metadata: Metadata = { title: 'Settings – Inkory', robots: { index: false } };

export default async function SettingsPage() {
  await requireUser();
  return <SettingsScreen />;
}
