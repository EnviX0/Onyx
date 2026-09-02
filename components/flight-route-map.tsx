"use client";

import { useMemo, useState } from "react";
import { project, greatCirclePoints, pointsToPath } from "./geo-utils";
import { WORLD_MAP_PATH, WORLD_MAP_VIEWBOX } from "./world-map-path";
import styles from "./flight-route-map.module.css";

const routes = [
  {
    from: { code: "TEB", city: "Teterboro", lat: 40.8501, lon: -74.0608 },
    to: { code: "VNY", city: "Van Nuys", lat: 34.2098, lon: -118.49 },
    distance: "2,410 nmi",
    duration: "4h 55m",
  },
  {
    from: { code: "LAX", city: "Los Angeles", lat: 33.9425, lon: -118.4081 },
    to: { code: "IBZ", city: "Ibiza", lat: 38.8729, lon: 1.3731 },
    distance: "5,300 nmi",
    duration: "10h 50m",
  },
  {
    from: { code: "OPF", city: "Miami", lat: 25.907, lon: -80.2784 },
    to: { code: "SBH", city: "St. Barthélemy", lat: 17.9036, lon: -62.8433 },
    distance: "1,050 nmi",
    duration: "2h 40m",
  },
];

export function FlightRouteMap() {
  const [active, setActive] = useState(0);
  const route = routes[active];

  const path = useMemo(() => pointsToPath(greatCirclePoints(route.from, route.to)), [route]);
  const [fx, fy] = project(route.from.lat, route.from.lon);
  const [tx, ty] = project(route.to.lat, route.to.lon);

  return (
    <div className={styles.wrap}>
      <div className={styles.readout}>
        <div>
          <span>Distance</span>
          <strong>{route.distance}</strong>
        </div>
        <div>
          <span>Est. flight time</span>
          <strong>{route.duration}</strong>
        </div>
        <div className={styles.routePicker}>
          {routes.map((r, i) => (
            <button
              key={r.from.code + r.to.code}
              type="button"
              className={i === active ? styles.pillActive : styles.pill}
              onClick={() => setActive(i)}
              aria-pressed={i === active}
            >
              {r.from.code} &rarr; {r.to.code}
            </button>
          ))}
        </div>
      </div>

      <svg key={active} className={styles.map} viewBox={WORLD_MAP_VIEWBOX} xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`Flight route from ${route.from.city} to ${route.to.city}`}>
        <path d={WORLD_MAP_PATH} className={styles.landmass} />

        <path d={path} className={styles.arcDraw} stroke="currentColor" strokeWidth="1.6" fill="none" />

        <g className={styles.tracker} style={{ offsetPath: `path('${path}')` }}>
          <circle r="4.5" fill="currentColor" />
        </g>

        <g>
          <circle cx={fx} cy={fy} r="3" fill="currentColor" />
          <text x={fx} y={fy - 12} className={styles.code}>{route.from.code}</text>
          <text x={fx} y={fy + 18} className={styles.city}>{route.from.city}</text>
        </g>
        <g>
          <circle cx={tx} cy={ty} r="3" fill="currentColor" />
          <text x={tx} y={ty - 12} className={styles.code}>{route.to.code}</text>
          <text x={tx} y={ty + 18} className={styles.city}>{route.to.city}</text>
        </g>
      </svg>
    </div>
  );
}
