export type AirportRecord = { name: string; city: string; metropolitanArea?: string|null; country: string; iataCode: string|null; icaoCode: string; latitude: number; longitude: number };

export const seedAirports: AirportRecord[] = [
  { name: "Toronto Pearson International Airport", city: "Toronto", metropolitanArea: "Greater Toronto Area", country: "Canada", iataCode: "YYZ", icaoCode: "CYYZ", latitude: 43.6777, longitude: -79.6248 },
  { name: "Billy Bishop Toronto City Airport", city: "Toronto", metropolitanArea: "Greater Toronto Area", country: "Canada", iataCode: "YTZ", icaoCode: "CYTZ", latitude: 43.6275, longitude: -79.3962 },
  { name: "Montréal–Trudeau International Airport", city: "Montréal", country: "Canada", iataCode: "YUL", icaoCode: "CYUL", latitude: 45.4706, longitude: -73.7408 },
  { name: "Vancouver International Airport", city: "Vancouver", country: "Canada", iataCode: "YVR", icaoCode: "CYVR", latitude: 49.1947, longitude: -123.1792 },
  { name: "Calgary International Airport", city: "Calgary", country: "Canada", iataCode: "YYC", icaoCode: "CYYC", latitude: 51.1315, longitude: -114.0106 },
  { name: "Ottawa International Airport", city: "Ottawa", country: "Canada", iataCode: "YOW", icaoCode: "CYOW", latitude: 45.3225, longitude: -75.6692 },
  { name: "Teterboro Airport", city: "Teterboro", metropolitanArea: "New York", country: "United States", iataCode: "TEB", icaoCode: "KTEB", latitude: 40.8501, longitude: -74.0608 },
  { name: "John F. Kennedy International Airport", city: "New York", metropolitanArea: "New York", country: "United States", iataCode: "JFK", icaoCode: "KJFK", latitude: 40.6413, longitude: -73.7781 },
  { name: "Van Nuys Airport", city: "Los Angeles", metropolitanArea: "Los Angeles", country: "United States", iataCode: "VNY", icaoCode: "KVNY", latitude: 34.2098, longitude: -118.4899 },
  { name: "Miami-Opa Locka Executive Airport", city: "Miami", metropolitanArea: "Miami", country: "United States", iataCode: "OPF", icaoCode: "KOPF", latitude: 25.907, longitude: -80.2784 },
  { name: "London Luton Airport", city: "London", metropolitanArea: "London", country: "United Kingdom", iataCode: "LTN", icaoCode: "EGGW", latitude: 51.8747, longitude: -0.3683 },
  { name: "Paris Le Bourget Airport", city: "Paris", metropolitanArea: "Paris", country: "France", iataCode: "LBG", icaoCode: "LFPB", latitude: 48.9694, longitude: 2.4414 },
];
