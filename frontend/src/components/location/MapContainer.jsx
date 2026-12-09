import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer as LeafletMap,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "./MapContainer.css";

const DEFAULT_CENTER = [30.3753, 69.3451];
const pinIcon = L.divIcon({
  className: "location-map-pin",
  html: "<span></span>",
  iconSize: [24, 32],
  iconAnchor: [12, 32],
});

function MapInteraction({ position, onSelect }) {
  const map = useMap();
  const latitude = position?.latitude;
  const longitude = position?.longitude;
  useMapEvents({
    click(event) {
      onSelect({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });

  useEffect(() => {
    if (latitude != null && longitude != null) {
      map.flyTo([latitude, longitude], Math.max(map.getZoom(), 15), { duration: 0.4 });
    }
  }, [latitude, longitude, map]);

  return position ? (
    <Marker
      position={[position.latitude, position.longitude]}
      draggable
      icon={pinIcon}
      eventHandlers={{
        dragend(event) {
          const point = event.target.getLatLng();
          onSelect({ latitude: point.lat, longitude: point.lng });
        },
      }}
    />
  ) : null;
}

function MapContainer({ position, onSelect }) {
  const center = position ? [position.latitude, position.longitude] : DEFAULT_CENTER;

  return (
    <div className="location-map">
      <LeafletMap center={center} zoom={position ? 15 : 5} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapInteraction position={position} onSelect={onSelect} />
      </LeafletMap>
      <p>Click the map to place the pin. The marker can be dragged to adjust it.</p>
    </div>
  );
}

export default MapContainer;
