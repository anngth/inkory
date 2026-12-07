import type { Metadata, Viewport } from 'next';
import '../index.css';
import { getSession } from '@/lib/server/api';
import AuthProvider from '@/components/AuthProvider';
import Header from '@/components/Header';

export const metadata: Metadata = {
  title: 'Inkory – Stories worth keeping',
  description: 'A place to read thoughtful stories and write your own.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#171717' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Resolve the session on the server so the first HTML already shows the
  // right header (no logged-out flash) and client islands start hydrated.
  const user = await getSession();
  return (
    <html lang="en">
      <body className="min-h-screen bg-page text-ink">
        <AuthProvider initialUser={user}>
          <Header />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
