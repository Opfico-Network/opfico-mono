import type { Metadata } from 'next';
import { HomeNav } from '@/components/HomeNav';
import { SandboxInstructor } from '@/components/SandboxInstructor';
import { SiteFooter } from '@/components/SiteFooter';
import './sandbox.css';

export const metadata: Metadata = {
  title: 'Guided Sandbox — Opfico Liquidity Network',
  description:
    'A live instructor walks you through Opfico’s Liquidity Manager and Liquidity Protocol. Start with Manager demo credentials.',
};

export default function SandboxPage() {
  return (
    <main className="sandbox-page">
      <HomeNav />
      <div className="site-container sandbox-shell">
        <SandboxInstructor />
      </div>
      <SiteFooter homeHref="/" />
    </main>
  );
}
