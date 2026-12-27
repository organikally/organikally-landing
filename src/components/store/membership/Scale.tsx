import type { CSSProperties } from 'react';

// The kirana scale: the price of the Club is the weight on the left, what it saves is the dal
// on the right. All sizes are in thousandths of the drawing's width, so it scales as one piece.
const at = (n: number) => `${n / 10}cqw`;
const ARM = 367; // pivot to the ring at each end of the beam
const PIVOT = { x: 500, y: 92 };
const PAN = { w: 300, h: 375, ring: 13, floor: 324 };
const MAX_TILT = 9;

const piece = 'absolute max-w-none select-none';
const move = 'transition-transform duration-500 ease-brand motion-reduce:transition-none';

function Pan({ side, tilt, children }: { side: -1 | 1; tilt: number; children: React.ReactNode }) {
  const angle = (tilt * Math.PI) / 180;
  const x = PIVOT.x + side * ARM * Math.cos(angle) - PAN.w / 2;
  const y = PIVOT.y + side * ARM * Math.sin(angle) - PAN.ring;
  return (
    <div
      className={`absolute left-0 top-0 ${move}`}
      style={{ width: at(PAN.w), height: at(PAN.h), transform: `translate(${at(x)}, ${at(y)})` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/home2/club/pan.webp"
        alt=""
        width={375}
        height={469}
        className="absolute inset-0 h-full w-full max-w-none"
      />
      {children}
    </div>
  );
}

function OnPan({ src, width, ratio }: { src: string; width: number; ratio: number }) {
  const style: CSSProperties = {
    width: at(width),
    height: at(width * ratio),
    left: at((PAN.w - width) / 2),
    bottom: at(PAN.h - PAN.floor),
  };
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={`${piece} transition-all duration-500 ease-brand motion-reduce:transition-none`}
      style={style}
    />
  );
}

export default function Scale({
  costPaise,
  savedPaise,
}: {
  costPaise: number;
  savedPaise: number;
}) {
  // Down on the side that weighs more, and level when they are equal.
  const lean = costPaise > 0 ? (savedPaise - costPaise) / costPaise : 0;
  const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, lean * MAX_TILT));
  // The heap grows with the money: twice the saving covers twice the area.
  const heap = Math.max(70, Math.min(235, 118 * Math.sqrt(savedPaise / Math.max(1, costPaise))));

  return (
    <div className="w-full [container-type:inline-size]" aria-hidden="true">
      <div className="relative" style={{ height: at(545) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/club/stand.webp"
          alt=""
          className={piece}
          style={{ width: at(222), height: at(480), left: at(PIVOT.x - 111), top: at(62) }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/club/beam.webp"
          alt=""
          className={`${piece} ${move}`}
          style={{
            width: at(760),
            height: at(65),
            left: at(PIVOT.x - 380),
            top: at(PIVOT.y - 32),
            transform: `rotate(${tilt}deg)`,
          }}
        />
        <Pan side={-1} tilt={tilt}>
          <OnPan src="/media/home2/club/weight.webp" width={118} ratio={281 / 214} />
        </Pan>
        <Pan side={1} tilt={tilt}>
          <OnPan src="/media/home2/club/dal.webp" width={heap} ratio={264 / 436} />
        </Pan>
      </div>
    </div>
  );
}
