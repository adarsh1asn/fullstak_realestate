'use client';
import { useState } from 'react';
import GoogleMapView from './GoogleMapView';
import LeafletMapView from './LeafletMapView';

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

export default function MapView(props) {
  const [fallbackNotice, setFallbackNotice] = useState('');

  if (GOOGLE_MAPS_API_KEY && !fallbackNotice) {
    return (
      <GoogleMapView
        {...props}
        apiKey={GOOGLE_MAPS_API_KEY}
        onFallback={(reason) => setFallbackNotice(`${reason}. Using interactive OpenStreetMap fallback.`)}
      />
    );
  }

  return <LeafletMapView {...props} notice={fallbackNotice} />;
}
