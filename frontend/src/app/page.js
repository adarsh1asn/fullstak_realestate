import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import SearchBar from '../components/SearchBar';
import NearMeSection from '../components/NearMeSection';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'PropFinder — Rental Houses & Homes for Sale',
  description: 'Search rental houses, apartments, and villas by city, price, BHK, or map area.',
};

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const CITIES = [
  { name: 'Hubballi', subtitle: 'Vidyanagar, Keshwapur, Gokul Road' },
  { name: 'Shirpur', subtitle: 'College Road, Nimzari Naka' },
  { name: 'Dhule', subtitle: 'Deopur, Station Road' },
  { name: 'Nashik', subtitle: 'Gangapur Road, College Road' },
  { name: 'Pune', subtitle: 'Wakad, Baner, Kothrud' },
];

async function fetchProperties(query) {
  try {
    const res = await fetch(`${API}/properties?${query}`, { cache: 'no-store' });
    if (!res.ok) return { items: [], total: 0 };
    return await res.json();
  } catch {
    return { items: [], total: 0 };
  }
}

export default async function HomePage() {
  const [rentData, saleData] = await Promise.all([
    fetchProperties('listingType=rent&limit=8'),
    fetchProperties('listingType=sale&limit=6'),
  ]);

  return (
    <div className="landing-page">
      <section className="hero">
        <h1>Find homes to rent or buy</h1>
        <p className="hero-copy">
          Browse verified flats, independent houses, and villas, or search directly on the map.
        </p>
        <SearchBar defaultType="" />
        <div className="hero-actions">
          <Link className="hero-pill icon-pill" href="/properties?nearMe=1">
            <MapPin size={14} />
            <span>Near me</span>
          </Link>
          <Link className="hero-pill" href="/properties?listingType=rent">Rentals ({rentData.total || 0})</Link>
          <Link className="hero-pill" href="/properties?listingType=sale">For sale ({saleData.total || 0})</Link>
          <Link className="hero-pill" href="/properties?listingType=rent&bhk=1">1 BHK</Link>
          <Link className="hero-pill" href="/properties?listingType=rent&bhk=2">2 BHK</Link>
          <Link className="hero-pill" href="/properties">Map view</Link>
        </div>
      </section>

      <section className="section-block">
        <div className="section-header">
          <h2>Browse by city</h2>
          <Link className="button-secondary button-link-sm icon-btn" href="/properties">
            <span>Open map</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="city-grid">
          {CITIES.map((city) => (
            <Link key={city.name} href={`/properties?city=${encodeURIComponent(city.name)}`} className="city-card">
              <strong>{city.name}</strong>
              <span>{city.subtitle}</span>
            </Link>
          ))}
        </div>
      </section>

      <NearMeSection />

      <section className="section-block">
        <div className="section-header">
          <h2>Houses &amp; flats for rent</h2>
          <Link className="button-secondary button-link-sm icon-btn" href="/properties?listingType=rent">
            <span>View all rentals</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        {rentData.items?.length ? (
          <div className="grid">
            {rentData.items.map((property) => <PropertyCard key={property._id} property={property} />)}
          </div>
        ) : (
          <p className="empty-state">No rental properties listed yet.</p>
        )}
      </section>

      <section className="section-block">
        <div className="section-header">
          <h2>Homes for sale</h2>
          <Link className="button-secondary button-link-sm icon-btn" href="/properties?listingType=sale">
            <span>View all for sale</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        {saleData.items?.length ? (
          <div className="grid">
            {saleData.items.map((property) => <PropertyCard key={property._id} property={property} />)}
          </div>
        ) : (
          <p className="empty-state">No homes for sale listed yet.</p>
        )}
      </section>

      <section className="cta-banner">
        <div>
          <h2>Have a property to rent or sell?</h2>
          <p>Post your listing with photos and pin its location on the map for local buyers and tenants.</p>
        </div>
        <div className="row">
          <Link className="button-link" href="/add-property">Post property</Link>
          <Link className="button-secondary button-link-sm" href="/register">Create account</Link>
        </div>
      </section>
    </div>
  );
}
