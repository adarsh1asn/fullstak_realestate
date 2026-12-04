export default function SearchBar({ defaultType = 'rent' }) {
  return (
    <form action="/properties" className="home-search">
      <label>
        <span>Looking to</span>
        <select name="listingType" defaultValue={defaultType}>
          <option value="">All (Buy &amp; Rent)</option>
          <option value="rent">Rent</option>
          <option value="sale">Buy</option>
        </select>
      </label>
      <label className="search-city">
        <span>Where</span>
        <input name="city" placeholder="City or neighborhood (e.g. Shirpur, Pune, Nashik)" />
      </label>
      <button>Search homes</button>
    </form>
  );
}
