/**
 * Real beaches used as demo spots. Coordinates are approximate (map display
 * only) and are not surf forecasts or official bathing-water sites.
 */
export const SEED_SPOTS = [
  { key: "hammamet", name: "Yasmine Hammamet Beach", city: "Hammamet", country: "Tunisia", lat: 36.367, lng: 10.536 },
  { key: "sousse", name: "Boujaafar Beach", city: "Sousse", country: "Tunisia", lat: 35.835, lng: 10.64 },
  { key: "marsa", name: "La Marsa Beach", city: "La Marsa", country: "Tunisia", lat: 36.881, lng: 10.33 },
  { key: "kelibia", name: "El Mansoura Beach", city: "Kelibia", country: "Tunisia", lat: 36.835, lng: 11.095 },
  { key: "tabarka", name: "Tabarka Beach", city: "Tabarka", country: "Tunisia", lat: 36.957, lng: 8.758 },
  { key: "biarritz", name: "Côte des Basques", city: "Biarritz", country: "France", lat: 43.478, lng: -1.566 },
  { key: "anglet", name: "Plage des Cavaliers", city: "Anglet", country: "France", lat: 43.525, lng: -1.528 },
  { key: "hossegor", name: "La Gravière", city: "Hossegor", country: "France", lat: 43.672, lng: -1.444 },
  { key: "lacanau", name: "Lacanau Océan", city: "Lacanau", country: "France", lat: 45.001, lng: -1.204 },
  { key: "bizerte", name: "Sidi Salem Beach", city: "Bizerte", country: "Tunisia", lat: 37.287, lng: 9.875 },
] as const;

export type SpotKey = (typeof SEED_SPOTS)[number]["key"];
