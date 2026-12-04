'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import LocationPickerMap from '../../components/LocationPickerMap';
import BackBar from '../../components/BackBar';

export default function PostProperty() {
  const [msg, setMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [location, setLocation] = useState({ lat: '', lng: '' });
  const { user, loading } = useAuth();
  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setIsError(true);
      return setMsg('Location is not supported by this browser.');
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ lat: String(coords.latitude), lng: String(coords.longitude) });
        setIsError(false);
        setMsg('Current location added.');
      },
      () => {
        setIsError(true);
        setMsg('Could not access your location. Please allow location permission or enter it manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }
  async function submit(e) {
    e.preventDefault();
    try {
      await api('/properties', { method: 'POST', form: new FormData(e.target) });
      setIsError(false);
      setMsg('Submitted! Your listing will appear after admin approval.');
      e.target.reset();
      setLocation({ lat: '', lng: '' });
    } catch (err) {
      setIsError(true);
      setMsg(err.message);
    }
  }
  if (loading) return <div className="post-property-shell"><BackBar variant="form" /><p className="page-loading">Loading your account…</p></div>;
  if (!user || !['owner', 'agent'].includes(user.role)) {
    return <div className="post-property-shell"><BackBar variant="form" /><section className="page-card"><h1>List a property</h1><p>Sign in as a property owner or agent to submit a listing.</p><Link className="button-link" href="/login">Sign in</Link></section></div>;
  }
  return (
    <div className="post-property-shell">
      <BackBar variant="form" />
      <form onSubmit={submit} className="post-property" style={{ display: 'grid', gap: 12 }}>
      <h2>Post a property</h2>
      <input name="title" placeholder="Title" required />
      <textarea name="description" placeholder="Description" />
      <div className="row">
        <select name="listingType"><option value="sale">Sale</option><option value="rent">Rent</option></select>
        <select name="propertyType">{['apartment', 'house', 'villa', 'plot', 'commercial'].map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <div className="row">
        <input name="price" type="number" placeholder="Price (₹)" required />
        <input name="bhk" type="number" placeholder="BHK" />
        <input name="areaSqft" type="number" placeholder="Area sq ft" />
      </div>
      <input name="city" placeholder="City" required />
      <input name="locality" placeholder="Locality" />
      <input name="address" placeholder="Address" />
      <div className="row" style={{ width: '100%' }}>
        <input name="lat" placeholder="Latitude" required value={location.lat} onChange={(e) => setLocation({ ...location, lat: e.target.value })} />
        <input name="lng" placeholder="Longitude" required value={location.lng} onChange={(e) => setLocation({ ...location, lng: e.target.value })} />
        <button type="button" className="alt icon-btn" onClick={useCurrentLocation}>
          <MapPin size={15} />
          <span>Use my location</span>
        </button>
      </div>
      <LocationPickerMap
        lat={location.lat}
        lng={location.lng}
        onPick={(pickedLat, pickedLng) => {
          setLocation({ lat: pickedLat.toFixed(6), lng: pickedLng.toFixed(6) });
          setIsError(false);
          setMsg('Location selected on map.');
        }}
      />
      <input name="amenities" placeholder="Amenities (comma separated)" />
      <input name="virtualTourUrl" placeholder="Virtual tour link (optional)" />
      <input name="images" type="file" accept="image/*" multiple />
      <button>Submit for approval</button>
      {msg && <p className={isError ? 'form-error' : 'map-hint'} role={isError ? 'alert' : 'status'}>{msg}</p>}
      </form>
    </div>
  );
}
