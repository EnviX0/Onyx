import { seedAirports, type AirportRecord } from "./data";
import { prisma } from "@/lib/prisma";

export interface AirportService { search(query: string, limit?: number): Promise<AirportRecord[]>; findByCode(code: string): Promise<AirportRecord | null> }

export class ImportedAirportService implements AirportService {
  async search(query: string, limit = 8) {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return [];
    return seedAirports.filter((airport) => [airport.name, airport.city, airport.metropolitanArea, airport.iataCode, airport.icaoCode].some((value) => value?.toLowerCase().includes(needle))).slice(0, limit);
  }
  async findByCode(code: string) {
    const normalized = code.toUpperCase();
    return seedAirports.find((airport) => airport.iataCode === normalized || airport.icaoCode === normalized) ?? null;
  }
}

export class DatabaseAirportService implements AirportService {
  async search(query:string,limit=8){const needle=query.trim();if(needle.length<2)return[];const normalized=needle.toUpperCase();const airports=await prisma.airport.findMany({where:{active:true,OR:[{iataCode:normalized},{icaoCode:normalized},{name:{contains:needle,mode:"insensitive"}},{city:{contains:needle,mode:"insensitive"}},{metropolitanArea:{contains:needle,mode:"insensitive"}}]},orderBy:[{iataCode:"asc"},{name:"asc"}],take:Math.min(Math.max(limit,1),20)});return airports.map(({name,city,metropolitanArea,country,iataCode,icaoCode,latitude,longitude})=>({name,city,metropolitanArea,country,iataCode,icaoCode,latitude,longitude}))}
  async findByCode(code:string){const normalized=code.trim().toUpperCase();const airport=await prisma.airport.findFirst({where:{active:true,OR:[{iataCode:normalized},{icaoCode:normalized}]}});if(!airport)return null;const{name,city,metropolitanArea,country,iataCode,icaoCode,latitude,longitude}=airport;return{name,city,metropolitanArea,country,iataCode,icaoCode,latitude,longitude}}
}

export const airportService: AirportService = new DatabaseAirportService();

export function estimateRoute(departure: AirportRecord, arrival: AirportRecord) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const deltaLat = radians(arrival.latitude - departure.latitude); const deltaLon = radians(arrival.longitude - departure.longitude);
  const a = Math.sin(deltaLat / 2) ** 2 + Math.cos(radians(departure.latitude)) * Math.cos(radians(arrival.latitude)) * Math.sin(deltaLon / 2) ** 2;
  const distanceNm = Math.round(3440.065 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  return { distanceNm, estimatedFlightTimeMinutes: Math.round((distanceNm / 430) * 60 + 30) };
}
