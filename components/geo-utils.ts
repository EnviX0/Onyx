const MAP_W = 1000;
const MAP_H = 500;

export function project(lat: number, lon: number): [number, number] {
  const x = (lon + 180) * (MAP_W / 360);
  const y = (90 - lat) * (MAP_H / 180);
  return [x, y];
}

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}
function toDeg(rad: number) {
  return (rad * 180) / Math.PI;
}

export function greatCirclePoints(
  from: { lat: number; lon: number },
  to: { lat: number; lon: number },
  steps = 48
): [number, number][] {
  const lat1 = toRad(from.lat), lon1 = toRad(from.lon);
  const lat2 = toRad(to.lat), lon2 = toRad(to.lon);
  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2
      )
    );
  if (d === 0) return [project(from.lat, from.lon)];

  const points: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = Math.sin((1 - t) * d) / Math.sin(d);
    const b = Math.sin(t * d) / Math.sin(d);
    const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
    const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
    const z = a * Math.sin(lat1) + b * Math.sin(lat2);
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y));
    const lon = Math.atan2(y, x);
    points.push(project(toDeg(lat), toDeg(lon)));
  }
  return points;
}

export function pointsToPath(points: [number, number][]): string {
  let d = "";
  let prevX: number | null = null;
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    const jump = prevX !== null && Math.abs(x - prevX) > MAP_W / 2;
    d += `${i === 0 || jump ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    prevX = x;
  }
  return d;
}
