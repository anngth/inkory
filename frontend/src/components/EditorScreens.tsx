'use client';

import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import StoryEditor, { type StoryInitial, type StoryPayload } from '@/components/StoryEditor';

export function WriteStory({ username }: { username: string }) {
  const router = useRouter();
  return (
    <StoryEditor
      mode="create"
      username={username}
      onSubmit={async (payload: StoryPayload) => {
        const response = await api.post('/articles', payload);
        router.push(`/article/${response.data.id}`);
        router.refresh();
      }}
      onCancel={() => router.back()}
    />
  );
}

export function EditStory({
  id,
  username,
  initial,
}: {
  id: string;
  username: string;
  initial: StoryInitial;
}) {
  const router = useRouter();
  return (
    <StoryEditor
      mode="edit"
      username={username}
      initial={initial}
      onSubmit={async (payload: StoryPayload) => {
        await api.put(`/articles/${id}`, payload);
        router.push(`/article/${id}`);
        router.refresh();
      }}
      onCancel={() => router.push(`/article/${id}`)}
    />
  );
}
