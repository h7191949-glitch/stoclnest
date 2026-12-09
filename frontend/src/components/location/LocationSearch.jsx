import { useState } from "react";
import { searchLocations } from "../../utils/locationGeocoding";
import "./LocationSearch.css";

function LocationSearch({ onSelect }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(event) {
    event.preventDefault();
    if (query.trim().length < 3) {
      setError("Enter at least 3 characters to search.");
      return;
    }
    setLoading(true);
    setError("");
    setResults([]);
    try {
      const locations = await searchLocations(query.trim());
      setResults(locations);
      if (locations.length === 0) setError("No matching locations found.");
    } catch (requestError) {
      setError(requestError.message || "Could not search for that location.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="location-search">
      <form className="location-search-form" onSubmit={search}>
        <label htmlFor="location-search-input">Search for a place</label>
        <div>
          <input
            id="location-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Area, street, landmark or city"
            autoComplete="off"
          />
          <button type="submit" disabled={loading}>{loading ? "Searching…" : "Search"}</button>
        </div>
      </form>
      {error && <p className="location-search-error" role="status">{error}</p>}
      {results.length > 0 && (
        <ul className="location-search-results">
          {results.map((result) => (
            <li key={`${result.latitude}-${result.longitude}`}>
              <button type="button" onClick={() => { onSelect(result); setResults([]); }}>
                {result.formattedAddress}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default LocationSearch;
