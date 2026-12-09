import { useEffect, useState } from "react";
import { reverseGeocode } from "../../utils/locationGeocoding";
import LocationSearch from "./LocationSearch";
import MapContainer from "./MapContainer";
import SelectedAddress from "./SelectedAddress";
import "./LocationPicker.css";

function LocationPicker({
  initialLocation,
  onConfirm,
  onClose,
  title = "Select delivery location",
  description = "Search or place a pin, then confirm the address.",
  confirmLabel = "Confirm Location",
  addressLabel = "Selected delivery address",
}) {
  const [location, setLocation] = useState(initialLocation || null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [error, setError] = useState("");
  const latitude = location?.latitude;
  const longitude = location?.longitude;
  const formattedAddress = location?.formattedAddress;

  useEffect(() => {
    if (latitude == null || longitude == null || formattedAddress) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setAddressLoading(true);
      setError("");
      try {
        const address = await reverseGeocode(latitude, longitude, controller.signal);
        setLocation((current) => current
          && current.latitude === latitude
          && current.longitude === longitude
          ? { ...current, ...address }
          : current);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Could not identify this location. Try another point.");
        }
      } finally {
        if (!controller.signal.aborted) setAddressLoading(false);
      }
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [formattedAddress, latitude, longitude]);

  function selectCoordinates(coordinates) {
    setError("");
    setLocation({ ...coordinates, formattedAddress: "", city: "", area: "", instructions: location?.instructions || "" });
  }

  function useCurrentLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError("This browser does not support location access.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => selectCoordinates({ latitude: coords.latitude, longitude: coords.longitude }),
      (geoError) => setError(
        geoError.code === geoError.PERMISSION_DENIED
          ? "Location permission was denied. Allow it in your browser settings or choose a point on the map."
          : "Could not get your current location. Choose a point on the map instead."
      ),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  function confirm() {
    if (!location?.formattedAddress || addressLoading) return;
    onConfirm(location);
  }

  return (
    <div className="location-picker-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        className="location-picker-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-picker-title"
      >
        <header className="location-picker-header">
          <div>
            <h2 id="location-picker-title">{title}</h2>
            <p>{description}</p>
          </div>
          <button type="button" aria-label="Close location picker" onClick={onClose}>×</button>
        </header>
        <LocationSearch onSelect={setLocation} />
        <button className="location-current-button" type="button" onClick={useCurrentLocation}>
          Use My Current Location
        </button>
        <MapContainer position={location} onSelect={selectCoordinates} />
        {addressLoading && <p className="location-picker-loading" role="status">Identifying address…</p>}
        <SelectedAddress location={location} label={addressLabel} />
        <label className="location-instructions">
          Delivery instructions (optional)
          <textarea
            value={location?.instructions || ""}
            maxLength={300}
            rows={2}
            placeholder="Apartment, gate or drop-off instructions"
            onChange={(event) => setLocation((current) => current
              ? { ...current, instructions: event.target.value }
              : current)}
          />
        </label>
        {error && <p className="location-picker-error" role="alert">{error}</p>}
        <footer className="location-picker-actions">
          <button type="button" className="location-cancel-button" onClick={onClose}>Cancel</button>
          <button type="button" onClick={confirm} disabled={!location?.formattedAddress || addressLoading}>
            {confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}

export default LocationPicker;
