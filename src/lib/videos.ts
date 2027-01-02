import data from '@/content/videos.json';
import { SITE_URL } from '@/lib/site';

/** Posters, and the first ten videos, are files of this site. Newer videos give their full address in our storage. */
const BASE = process.env.NEXT_PUBLIC_VIDEO_MEDIA_BASE || '/media/explainers';
const at = (file: string) => (file.startsWith('https://') ? file : `${BASE}/${file}`);

type Entry = {
  title: string;
  description: string;
  video: string;
  poster: string;
  seconds: number;
  uploaded: string;
  transcript: string[];
};

const videos = data as Record<string, Entry>;
const abs = (src: string) => (src.startsWith('http') ? src : `${SITE_URL}${src}`);

/** The explainer video for a page path such as `/guides/what-is-makhana/`, if it has one. */
export function videoFor(path: string) {
  const v = videos[path];
  return v ? { ...v, src: at(v.video), poster: at(v.poster) } : null;
}

export type PageVideoData = NonNullable<ReturnType<typeof videoFor>>;

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function videoSchema(v: PageVideoData) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.title,
    description: v.description,
    thumbnailUrl: [abs(v.poster)],
    uploadDate: v.uploaded,
    duration: `PT${Math.floor(v.seconds / 60)}M${v.seconds % 60}S`,
    contentUrl: abs(v.src),
    transcript: v.transcript.join(' '),
    inLanguage: 'hi-Latn',
  };
}

// The sitemap writer does not escape text, so characters XML reserves are escaped here.
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The `videos` field of a sitemap entry; empty for pages without a video. */
export function sitemapVideos(path: string) {
  const v = videoFor(path);
  if (!v) return {};
  return {
    videos: [
      {
        title: xml(v.title),
        description: xml(v.description),
        thumbnail_loc: abs(v.poster),
        content_loc: abs(v.src),
        duration: v.seconds,
        publication_date: v.uploaded,
      },
    ],
  };
}
