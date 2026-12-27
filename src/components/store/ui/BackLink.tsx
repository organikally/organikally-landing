import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function BackLink({
  href,
  children,
  className = '',
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 text-note font-semibold text-yellow-ink hover:text-ink ${className}`}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {children}
    </Link>
  );
}
