import type { Metadata, Viewport } from 'next';
import { PwaSupport } from '@/components/pwa/PwaSupport';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b1422' },
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
  ],
};

export const metadata: Metadata = {
  title: {
    default: 'Devventory — مشاريعي',
    template: '%s | Devventory',
  },
  applicationName: 'Devventory',
  description: 'مركز قيادة المشاريع التقنية وإدارة التطبيقات والمهام والملاحظات والخدمات',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Devventory',
  },
  openGraph: {
    title: 'Devventory — مشاريعي',
    description: 'مركز قيادة المشاريع التقنية وإدارة التطبيقات والمهام والملاحظات والخدمات',
    siteName: 'Devventory',
    type: 'website',
    images: [{ url: '/devventory-logo-fill.png', alt: 'Devventory' }],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inconsolata:wght@400;500;600;700&family=Cairo:wght@400;600;700;800&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-full antialiased">
        <PwaSupport />
        {children}
      </body>
    </html>
  );
}
