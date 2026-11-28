import type { Metadata } from 'next';
import { Archivo, Archivo_Black } from 'next/font/google';
import React from 'react';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { PixelSiteProvider } from '@/components/WalletProvider';
import './globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-archivo',
  display: 'swap'
});

const archivoDisplay = Archivo_Black({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-archivo-display',
  display: 'swap'
});

export const metadata: Metadata = {
  title: 'PixelSite: Every coin gets a game.',
  description: 'Launch a coin on pump.fun. An AI builds its game, then keeps adding to it as the coin trades.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${archivoDisplay.variable}`}>
      <body>
        <PixelSiteProvider>
          <div id="root">
            <a href="#main-content" className="skip">Skip to content</a>
            <SiteHeader />
            <main id="main-content">{children}</main>
            <SiteFooter />
          </div>
        </PixelSiteProvider>
      </body>
    </html>
  );
}
