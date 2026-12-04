import { CheckCircle2, ExternalLink } from 'lucide-react';
import EMICalculator from '../../../components/EMICalculator';
import ChatBox from '../../../components/ChatBox';
import InquiryForm from '../../../components/InquiryForm';
import ImageGallery from '../../../components/ImageGallery';
import FavoriteButton from '../../../components/FavoriteButton';
import ReportButton from '../../../components/ReportButton';
import PropertyMiniMap from '../../../components/PropertyMiniMap';
import BackBar from '../../../components/BackBar';
import { inr } from '../../../services/api';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const load = (id) => fetch(`${API}/properties/${id}`, { cache: 'no-store' })
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);

export async function generateMetadata({ params }) {
  const p = await load(params.id);
  const details = [p?.bhk ? `${p.bhk} BHK` : null, p?.propertyType].filter(Boolean).join(' ');
  return p ? { title: p.title, description: `${details} in ${p.city} for ${inr(p.price)}`, openGraph: { images: p.images?.[0] ? [p.images[0].url] : [] } } : {};
}

export default async function PropertyPage({ params }) {
  const p = await load(params.id);
  if (!p) return <><BackBar backHref="/properties" /><h2>Property not found</h2></>;
  const jsonLd = { '@context': 'https://schema.org', '@type': 'RealEstateListing', name: p.title, offers: { '@type': 'Offer', price: p.price, priceCurrency: 'INR' } };
  const isRental = p.listingType === 'rent';
  const summary = [
    `${inr(p.price)}${isRental ? ' / month' : ''}`,
    p.bhk ? `${p.bhk} BHK` : null,
    p.areaSqft ? `${p.areaSqft} sq ft` : null,
    [p.locality, p.city].filter(Boolean).join(', '),
  ].filter(Boolean).join(' · ');
  return (
    <article>
      <BackBar backHref="/properties" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1>
        {p.title}{' '}
        {p.owner?.verifiedAgent && (
          <span className="badge icon-pill">
            <CheckCircle2 size={14} />
            <span>Verified agent</span>
          </span>
        )}
      </h1>
      <p>{summary}</p>
      <div className="row" style={{ marginBottom: 16 }}>
        <FavoriteButton propertyId={p._id} />
        <ReportButton propertyId={p._id} />
      </div>
      <ImageGallery images={p.images} title={p.title} />
      <p>{p.description}</p>
      <p><b>Amenities:</b> {p.amenities?.join(', ') || '—'}</p>
      {p.virtualTourUrl && (
        <p>
          <a className="icon-pill" href={p.virtualTourUrl} target="_blank" rel="noopener noreferrer">
            <span>Virtual tour</span>
            <ExternalLink size={14} />
          </a>
        </p>
      )}
      <h3>Price history</h3>
      <ul>{p.priceHistory?.map((h, i) => <li key={i}>{new Date(h.date).toLocaleDateString()} — {inr(h.price)}</li>)}</ul>
      <PropertyMiniMap coordinates={p.location?.coordinates} title={p.title} />
      {isRental ? (
        <div><InquiryForm propertyId={p._id} /><ChatBox propertyId={p._id} /></div>
      ) : (
        <div className="split">
          <EMICalculator price={p.price} />
          <div><InquiryForm propertyId={p._id} /><ChatBox propertyId={p._id} /></div>
        </div>
      )}
    </article>
  );
}
