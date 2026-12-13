import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'villa — ویلا | گشت‌وگذار معماری سه‌بعدی',
  description:
    'تجربه تعاملی و سه‌بعدی ویلای یک‌طبقه ۱۰×۱۰ متری در موبایل و دسکتاپ با نورپردازی روز و شب، فیوز کل برق، آینه‌های واقعی، استخر جلویی و لوازم خانگی تعاملی.',
  openGraph: {
    title: 'villa — ویلا',
    description:
      'گشت‌وگذار سه‌بعدی در ویلای مدرن ۱۰×۱۰ متری با لنز عریض موبایل و فضاهای تعاملی.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'villa — ویلا',
    description:
      'گشت‌وگذار سه‌بعدی در ویلای مدرن ۱۰×۱۰ متری در موبایل و دسکتاپ.',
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
    <html lang="fa" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap"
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
