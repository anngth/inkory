'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search as SearchIcon } from 'lucide-react';

export default function SearchForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initial);

  return (
    <form
      role="search"
      className="pt-10"
      onSubmit={e => {
        e.preventDefault();
        if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      }}
    >
      <label className="flex items-center gap-3 border-b border-line-2 focus-within:border-ink pb-3 text-ink-2">
        <SearchIcon size={24} strokeWidth={1.5} />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search stories"
          aria-label="Search for articles..."
          autoFocus={!initial}
          className="w-full bg-transparent outline-none text-2xl text-ink placeholder:text-ink-3"
        />
      </label>
    </form>
  );
}
