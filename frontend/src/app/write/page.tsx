import type { Metadata } from 'next';
import { requireUser } from '@/lib/server/api';
import { WriteStory } from '@/components/EditorScreens';

export const metadata: Metadata = { title: 'New story – Inkory', robots: { index: false } };

export default async function WritePage() {
  const user = await requireUser();
  return <WriteStory username={user.username} />;
}
