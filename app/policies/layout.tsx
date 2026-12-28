import type { ReactNode } from 'react';
import PolicyTabs from '@/components/policies/PolicyTabs';
import StoryShell from '@/components/story/StoryShell';

// The four policies share one row of tabs. A detail only the owner can give (business name,
// address, grievance officer) is described in words until it is filled in; it is never invented.
export default function PoliciesLayout({ children }: { children: ReactNode }) {
  return (
    <StoryShell>
      <PolicyTabs />
      {children}
    </StoryShell>
  );
}
