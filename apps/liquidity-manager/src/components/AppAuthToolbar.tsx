import type { ReactNode } from 'react';
import { AuthToolbar } from '@opfico/ui';
import { WEBSITE_URL } from '../urls';

type AppAuthToolbarProps = {
  left?: ReactNode;
};

/** Auth toolbar with a persistent link back to the main Opfico website. */
export function AppAuthToolbar({ left }: AppAuthToolbarProps) {
  return <AuthToolbar left={left} networkHref={WEBSITE_URL} networkLabel="Network home" />;
}
