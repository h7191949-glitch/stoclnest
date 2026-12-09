import "./SelectedAddress.css";

function SelectedAddress({ location, onEdit, compact = false, label = "Selected delivery address" }) {
  if (!location?.formattedAddress) {
    return <p className="selected-address-empty">Select a point on the map to identify its address.</p>;
  }

  return (
    <div className={`selected-address${compact ? " selected-address-compact" : ""}`}>
      <div>
        <strong>{label}</strong>
        <p>{location.formattedAddress}</p>
        {(location.area || location.city) && (
          <small>{[location.area, location.city].filter(Boolean).join(", ")}</small>
        )}
        {location.instructions && <small>Instructions: {location.instructions}</small>}
      </div>
      {onEdit && <button type="button" onClick={onEdit}>Change location</button>}
    </div>
  );
}

export default SelectedAddress;
