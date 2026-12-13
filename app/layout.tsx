import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Villa Khane 3D — Interactive Architectural Villa Game',
  description:
    'Explore a richly detailed single-story 10x10m modern villa in 3D on mobile and desktop with interactive appliances, sunlit atrium, pool patio, and hidden architectural keys.',
  openGraph: {
    title: 'Villa Khane 3D — Interactive Architectural Villa Game',
    description:
      'Explore a richly detailed 10x10m modern villa in 3D with interactive rooms, day-to-night lighting, and hidden treasures.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Villa Khane 3D — Interactive Architectural Villa Game',
    description:
      'Explore a richly detailed 10x10m modern villa in 3D on mobile and desktop.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#14171c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        data-state="title"
        className="bg-[#14171c] text-[#f5f1e8] antialiased overflow-hidden select-none touch-none"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
