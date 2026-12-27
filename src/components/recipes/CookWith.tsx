import Tile from '@/components/market/Tile';
import type { StorefrontProduct } from '@/lib/store/types';

/** The recipe's ingredients that can be put in the cart from here. */
export default function CookWith({ products }: { products: StorefrontProduct[] }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="shelf" className="mt-16 lg:mt-24">
      <h2 id="shelf" className="text-head">
        Cook it with
      </h2>
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
        {products.map((p) => (
          <Tile key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
