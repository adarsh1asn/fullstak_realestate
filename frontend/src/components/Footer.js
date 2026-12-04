import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-footer">
      <Link className="brand footer-brand" href="/">PropFinder</Link>
      <span>Property listings across Maharashtra &amp; Karnataka</span>
      <div className="footer-links">
        <Link href="/properties?listingType=rent">Rent</Link>
        <Link href="/properties?listingType=sale">Buy</Link>
        <Link href="/properties">Map Search</Link>
        <Link href="/add-property">List Property</Link>
      </div>
    </footer>
  );
}
