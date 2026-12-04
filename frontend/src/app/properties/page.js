import Explorer from '../../components/Explorer';
import BackBar from '../../components/BackBar';

export const metadata = { title: 'Properties for sale and rent' };

export default async function PropertiesPage({ searchParams }) {
  const params = await searchParams;
  const { nearMe, ...apiParams } = params || {};
  const qs = new URLSearchParams(apiParams).toString();
  const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  const initial = await fetch(`${API}/properties?${qs}`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { items: [], pages: 1, total: 0 }))
    .catch(() => ({ items: [], pages: 1, total: 0 }));
  return (
    <>
      <BackBar backHref="/" />
      <Explorer initial={initial} initialFilters={apiParams} autoNearMe={nearMe === '1'} />
    </>
  );
}
