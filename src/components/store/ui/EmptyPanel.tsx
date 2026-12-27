import type { ReactNode } from 'react';

/** A list with nothing in it yet: the basket, one sentence, and where to go. */
export default function EmptyPanel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-card bg-white px-6 py-12 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/home2/basket.webp" alt="" width={300} height={147} className="h-auto w-48" />
      <h2 className="mt-6 text-title">{title}</h2>
      <p className="mt-2 max-w-md text-copy text-ink">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
