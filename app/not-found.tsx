import Link from 'next/link';
import { lookOf } from '@/components/market/data';
import StoryShell from '@/components/story/StoryShell';
import { getCategories, getStoreContent } from '@/lib/store/api';
import { categoryHref } from '@/lib/store/categories';
import { menuDepartments } from '@/lib/store/menu';

// A dead link lands somewhere cheerful, with the shop's departments one tap away.
export default async function NotFound() {
  const [live, content] = await Promise.all([getCategories(), getStoreContent()]);
  const departments = menuDepartments(content.departments, live).filter((d) => !d.hidden);
  return (
    <StoryShell>
      <div className="relative [container-type:inline-size]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/pages/goat.webp"
          srcSet="/media/pages/goat-800.webp 800w, /media/pages/goat.webp 1536w"
          sizes="(min-width: 1200px) 1120px, 100vw"
          alt="A goat on its hind legs eating the corner of a signboard beside a mustard field"
          width={1536}
          height={1024}
          className="aspect-[3/2] w-full rounded-card object-cover md:aspect-[2/1] md:object-top lg:rounded-[40px]"
        />
        <h1 className="absolute left-[33%] top-[17%] flex h-[44%] w-[53%] items-center justify-center text-center text-[6.6cqw] !leading-[1.1] !text-forest md:top-[23%] md:h-[55%]">
          Yeh panna bakri kha gayi.
        </h1>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
        <p className="max-w-xl text-pretty text-lead text-ink">
          The goat ate this page. The link may be old, but the kitchen is still full.
        </p>
        <Link
          href="/store/"
          className="inline-flex h-14 items-center rounded-full bg-yellow px-8 text-copy font-semibold text-ink transition hover:bg-yellow-deep active:scale-[0.98]"
        >
          Go to the shop
        </Link>
      </div>
      <ul className="mt-10 flex flex-wrap justify-center gap-y-6 md:justify-between">
        {departments.map((d) => (
          <li key={d.key} className="w-1/3 px-2 md:w-auto md:px-0">
            <Link
              href={categoryHref(d.slug)}
              className="group flex flex-col items-center text-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lookOf(d.key).art}
                alt=""
                width={120}
                height={112}
                className="h-20 w-auto object-contain transition-transform duration-300 ease-brand group-hover:-translate-y-1 md:h-24"
              />
              <span className="mt-2 text-copy font-semibold text-ink underline-offset-4 group-hover:underline">
                {d.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </StoryShell>
  );
}
