# Airport dataset source

The supplied Apple Numbers document was identified as an OurAirports export, but spreadsheet conversion had corrupted identifier-like values into scientific notation. The generated `airports.json` therefore uses the official UTF-8 OurAirports `airports.csv` downloaded on 2026-07-22; the upstream page reported that snapshot as last modified 2026-07-21.

- Source: https://ourairports.com/data/
- Dictionary: https://ourairports.com/help/data-dictionary.html
- License: Public Domain / Unlicense
- Refresh command: `npm run airports:prepare -- /path/to/airports.csv`
- Database sync: `npm run db:airports`

Import policy: include large, medium, and small airports plus seaplane bases; exclude closed facilities, heliports, and balloon ports; require a name, valid coordinates, and a selectable 3–4 character IATA/GPS/local identifier; prefer `gps_code`, falling back to OurAirports `ident`; resolve duplicate operational codes deterministically by facility type; preserve IATA when unique. The current processed snapshot contains 34,991 facilities.

OurAirports states that the data has no guarantee of accuracy or fitness for use. It supports customer search and route estimation only. It must not be represented as authoritative navigation, operational, customs, runway, NOTAM, or live-availability data.
