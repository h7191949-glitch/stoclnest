const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org";
let requestQueue = Promise.resolve();
let lastRequestAt = 0;

function requestNominatim(path, signal) {
  const request = async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
    lastRequestAt = Date.now();
    const response = await fetch(`${NOMINATIM_ENDPOINT}${path}`, {
      headers: { "Accept-Language": navigator.language || "en" },
      signal,
    });
    if (!response.ok) throw new Error("Location service is temporarily unavailable.");
    return response.json();
  };
  const result = requestQueue.then(request);
  requestQueue = result.catch(() => {});
  return result;
}

function addressParts(address = {}) {
  return {
    city: address.city || address.town || address.village || address.municipality || address.county || "",
    area: address.suburb || address.neighbourhood || address.quarter || address.district || "",
  };
}

export async function searchLocations(query, signal) {
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "5",
  });
  const results = await requestNominatim(`/search?${params}`, signal);
  return results.map((result) => ({
    latitude: Number(result.lat),
    longitude: Number(result.lon),
    formattedAddress: result.display_name,
    ...addressParts(result.address),
  }));
}

export async function reverseGeocode(latitude, longitude, signal) {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    format: "jsonv2",
    addressdetails: "1",
    zoom: "18",
  });
  const result = await requestNominatim(`/reverse?${params}`, signal);
  if (!result.display_name) throw new Error("No address found at this map location.");
  return {
    latitude,
    longitude,
    formattedAddress: result.display_name,
    ...addressParts(result.address),
  };
}
