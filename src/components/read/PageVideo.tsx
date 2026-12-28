import { clock, type PageVideoData } from '@/lib/videos';

/** Only the poster loads with the page; the video is fetched when the reader presses play. */
export default function PageVideo({ video }: { video: PageVideoData }) {
  return (
    <section aria-labelledby="page-video" className="mb-10 rounded-card bg-market-pista p-3 md:p-4">
      <video
        controls
        playsInline
        preload="none"
        poster={video.poster}
        width={1280}
        height={720}
        aria-label={`${video.title} Video in Hinglish`}
        className="aspect-video h-auto w-full rounded-2xl bg-forest"
      >
        <source src={video.src} type="video/mp4" />
      </video>
      <div className="px-3 pb-3 pt-4">
        <h2 id="page-video" className="text-title">
          Watch: {video.title}
        </h2>
        <p className="tnum mt-1 text-copy text-ink">{clock(video.seconds)} minutes, in Hinglish with captions</p>
        <details className="mt-2">
          <summary className="cursor-pointer py-2 text-copy font-semibold text-forest">Read it instead</summary>
          <div lang="hi-Latn" className="mt-2 space-y-4 text-copy text-ink">
            <p lang="en">{video.description}</p>
            {video.transcript.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}
