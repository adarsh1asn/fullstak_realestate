import '../styles/globals.css';
import 'leaflet/dist/leaflet.css';
import { Suspense } from 'react';
import { AuthProvider } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import NavTracker from '../components/NavTracker';

export const metadata = {
  title: { default: 'PropFinder — Buy, Rent & Sell Property', template: '%s | PropFinder' },
  description: 'Search verified properties on a map by city, price, BHK and more.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#18323f',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Suspense fallback={null}>
            <NavTracker />
          </Suspense>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
