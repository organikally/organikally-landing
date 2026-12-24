import type { Metadata } from 'next';
import RequireCustomer from '@/components/store/RequireCustomer';
import CheckoutView from '@/components/store/checkout/CheckoutView';
import { getPolicyNumbers } from '@/lib/store/api';

// Auth-gated, customer-only, not indexed (STORE_CONTRACT §2.2 / §8).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const policy = await getPolicyNumbers();
  return (
    <RequireCustomer>
      <CheckoutView policy={policy} />
    </RequireCustomer>
  );
}
