import type { Metadata, Viewport } from 'next';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/paytone-one/400.css';
import './globals.css';

const title = 'Kérésì: 3D Christmas cards for WhatsApp';
const description = 'Decorate a 3D tree, pick your language, wrap it and send it on WhatsApp.';
export const metadata: Metadata = { title, description, openGraph: { title, description } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#F8C7D0' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
