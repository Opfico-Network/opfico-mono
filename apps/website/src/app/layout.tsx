import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Opfico — Liquidity Infrastructure for Prediction Markets',
    template: '%s | Opfico',
  },
  description:
    'Opfico provides liquidity infrastructure for prediction markets — Liquidity Manager for operators and Liquidity Protocol for market makers.',
  metadataBase: new URL('https://opfico.network'),
  openGraph: {
    title: 'Opfico — Liquidity Infrastructure for Prediction Markets',
    description:
      'Attract, manage, and earn from liquidity across prediction markets with Opfico.',
    type: 'website',
    siteName: 'Opfico',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Questrial&display=swap"
          rel="stylesheet"
        />
        <link rel="preload" href="/fonts/CABRISA.otf" as="font" type="font/otf" crossOrigin="anonymous" />
        <link
          rel="preload"
          href="/fonts/CABRISA-Light.otf"
          as="font"
          type="font/otf"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
