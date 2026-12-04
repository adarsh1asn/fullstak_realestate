export default function FilterPanel({ filters, onChange, onSave, onClear, hasGeo }) {
  return (
    <div className="filter-panel">
      <input className="filter-search" aria-label="Search keywords" placeholder="Keyword or address" value={filters.q || ''} onChange={onChange('q')} />
      <input aria-label="City" placeholder="City" value={filters.city || ''} onChange={onChange('city')} />
      <select aria-label="Listing type" value={filters.listingType || ''} onChange={onChange('listingType')}>
        <option value="">Buy &amp; Rent</option>
        <option value="sale">Buy</option>
        <option value="rent">Rent</option>
      </select>
      <input aria-label="Minimum price" type="number" placeholder="Min price ₹" value={filters.minPrice || ''} onChange={onChange('minPrice')} />
      <input aria-label="Maximum price" type="number" placeholder="Max price ₹" value={filters.maxPrice || ''} onChange={onChange('maxPrice')} />
      <select aria-label="Bedrooms" value={filters.bhk || ''} onChange={onChange('bhk')}>
        <option value="">Any BHK</option>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} BHK</option>)}
      </select>
      <select aria-label="Sort" value={filters.sort || 'newest'} onChange={onChange('sort')}>
        <option value="newest">Newest</option><option value="price_asc">Price low to high</option>
        <option value="price_desc">Price high to low</option><option value="relevance">Relevance</option>
      </select>
      <button type="button" className="button-secondary" onClick={onSave}>Save search</button>
      {hasGeo && <button type="button" className="button-secondary" onClick={onClear}>Clear map filter</button>}
    </div>
  );
}
