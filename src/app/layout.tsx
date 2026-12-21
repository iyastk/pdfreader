import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { SearchProvider } from '@/context/SearchContext';
import { PWAProvider } from '@/context/PWAContext';
import { LevelProvider } from '@/context/LevelContext';
import MobileBottomNav from '@/components/MobileBottomNav';
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar';

export const metadata: Metadata = {
  title: 'Kerala Study Reader — SSLC, +1 & +2',
  description:
    'A modern educational PDF reader for Kerala SSLC, HS First (+1), and HS Second (+2) students. Browse, search, and read study materials organized by class and subject.',
  keywords: ['Kerala', 'SSLC', 'Plus One', 'Plus Two', 'DHSE', 'PDF reader', 'study materials'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Study Reader',
  },
  openGraph: {
    title: 'Kerala Study Reader — SSLC, +1 & +2',
    description: 'Browse and read Kerala SSLC, Plus One (+1), and Plus Two (+2) study materials.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="notranslate" translate="no">
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="google" content="notranslate" />
        {/* Critical embedded CSS: renders instantly even on devices where external .css files fail or are restricted */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
              *, *::before, *::after { box-sizing: border-box; }
              body { margin: 0; padding: 0; }
              html, body { min-height: 100%; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f0f4ff; color: #0f172a; -webkit-tap-highlight-color: transparent; }
              main { padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px)) !important; }
              .mobile-bottom-nav { display: block !important; position: fixed !important; bottom: 0 !important; left: 0 !important; right: 0 !important; width: 100% !important; z-index: 9999 !important; }
              @media (min-width: 769px) { .mobile-bottom-nav { display: none !important; } }
            `,
          }}
        />
      </head>
      <body className="antialiased min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        >
          Skip to main content
        </a>
        <AuthProvider>
          <LevelProvider>
            <PWAProvider>
              <SearchProvider>
                <ServiceWorkerRegistrar />
                {children}
                <MobileBottomNav />
              </SearchProvider>
            </PWAProvider>
          </LevelProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
