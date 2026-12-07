import Link from 'next/link';

/** Centered sign-in / sign-up card with a serif greeting. */
export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="min-h-[calc(100vh-57px)] flex items-start sm:items-center justify-center px-6 py-14 bg-soft sm:bg-transparent">
      <div className="w-full max-w-[440px] sm:max-w-[680px] bg-page sm:shadow-[0_2px_10px_rgba(0,0,0,0.15)] dark:sm:border dark:sm:border-line rounded px-6 sm:px-14 py-14 text-center">
        <h1 className="font-display text-[28px] sm:text-[32px] text-ink">{title}</h1>
        <p className="mt-4 text-[15px] text-ink-2">{subtitle}</p>
        <div className="mt-10 mx-auto max-w-[300px] text-left">{children}</div>
        <p className="mt-10 text-[15px] text-ink">{footer}</p>
        <p className="mt-8 text-[13px] text-ink-3 max-w-[340px] mx-auto">
          By continuing you agree to treat other writers and readers with respect.{' '}
          <Link href="/" className="underline">
            Back to stories
          </Link>
        </p>
      </div>
    </div>
  );
}
