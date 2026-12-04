'use client';

import Link from 'next/link';
import { inr } from '../services/api';

export default function PropertyCard({ property, children }) {
  const image = property.images?.[0]?.thumbUrl || property.images?.[0]?.url || '/images/property-placeholder.svg';
  const badgeText = property.listingType === 'rent' ? 'For Rent' : 'For Sale';
  return (
    <article className="property-card">
      <Link href={`/property/${property._id}`} className="property-card-link">
        <div className="property-card-media">
          <img
            src={image}
            alt={property.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/images/property-placeholder.svg';
            }}
          />
          <span className={`listing-tag ${property.listingType === 'rent' ? 'tag-rent' : 'tag-sale'}`}>{badgeText}</span>
        </div>
        <div className="property-card-body">
          <div className="property-card-price">{inr(property.price)} {property.listingType === 'rent' && <small>/ month</small>}</div>
          <h3>{property.title}</h3>
          <p>{property.bhk || '—'} BHK · {[property.locality, property.city].filter(Boolean).join(', ')}</p>
        </div>
      </Link>
      {children && <div className="property-card-actions">{children}</div>}
    </article>
  );
}
