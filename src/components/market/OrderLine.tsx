import Link from 'next/link';

/**
 * What to know before ordering, said large and once. The packs stand straight on the page and the
 * hands reach in from the edge of the screen, so there is no box around any of it.
 */
export default function OrderLine({
  free,
  flat,
  licence,
}: {
  free: string | null;
  flat: string | null;
  licence: string;
}) {
  const link = 'font-semibold text-forest underline underline-offset-4';
  return (
    <section
      aria-labelledby="facts"
      className="relative flex flex-col overflow-hidden py-16 lg:min-h-[640px] lg:justify-center lg:py-24"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/home2/packing.webp"
        alt="Hands packing khapli atta, mustard oil, desi khand and toor dal into a delivery box"
        width={1456}
        height={830}
        loading="lazy"
        className="ml-auto h-auto w-[96%] max-w-[640px] lg:absolute lg:right-0 lg:top-1/2 lg:w-[56%] lg:max-w-[960px] lg:-translate-y-1/2"
      />
      <div className="mx-auto mt-10 w-full max-w-[1296px] px-6 lg:mt-0 lg:px-12">
        <div className="lg:w-[42%]">
          <h2 id="facts" className="text-head">
            {free && flat ? (
              <>
                Free delivery
                <br />
                over {free}.
              </>
            ) : (
              'Packed and sent to you.'
            )}
          </h2>
          <p className="mt-6 max-w-md text-lead text-ink lg:text-title lg:!leading-9">
            {free && flat
              ? `Below that it is ${flat}. `
              : 'Delivery cost is shown before you pay. '}
            Pay by UPI, card or netbanking.
          </p>
          <p className="tnum mt-8 text-copy text-ink">{licence}</p>
          <p className="mt-2 flex gap-6 text-copy">
            <Link href="/policies/shipping/" className={link}>
              Shipping
            </Link>
            <Link href="/policies/refunds/" className={link}>
              Refunds
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
