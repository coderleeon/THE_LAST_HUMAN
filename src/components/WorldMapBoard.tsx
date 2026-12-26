import { useState } from "react";
import { StayAliveTicker } from "./StayAliveTicker";
import { countryName, type CountryCount, type TickerItem } from "@/lib/ticker";

/** Approximate marker positions on a 1000x460 world map. */
const CENTROIDS: Record<string, { x: number; y: number }> = {
  CA: { x: 178, y: 102 }, US: { x: 188, y: 162 }, MX: { x: 184, y: 214 },
  BR: { x: 286, y: 315 }, AR: { x: 268, y: 392 }, CL: { x: 256, y: 362 },
  CO: { x: 262, y: 252 }, PE: { x: 252, y: 290 }, VE: { x: 282, y: 242 },
  EC: { x: 244, y: 266 }, BO: { x: 268, y: 318 }, PY: { x: 280, y: 345 },
  UY: { x: 288, y: 362 }, GT: { x: 172, y: 226 }, CU: { x: 222, y: 205 },
  DO: { x: 238, y: 214 }, PA: { x: 234, y: 236 }, CR: { x: 216, y: 232 },
  GB: { x: 455, y: 104 }, IE: { x: 442, y: 102 }, FR: { x: 475, y: 138 },
  ES: { x: 460, y: 158 }, PT: { x: 450, y: 156 }, DE: { x: 497, y: 122 },
  NL: { x: 489, y: 114 }, BE: { x: 487, y: 124 }, CH: { x: 491, y: 140 },
  AT: { x: 507, y: 140 }, IT: { x: 500, y: 168 }, SE: { x: 514, y: 82 },
  NO: { x: 502, y: 68 }, DK: { x: 497, y: 106 }, FI: { x: 528, y: 86 },
  PL: { x: 522, y: 124 }, CZ: { x: 512, y: 132 }, GR: { x: 518, y: 172 },
  HU: { x: 518, y: 142 }, RO: { x: 532, y: 144 }, BG: { x: 532, y: 156 },
  HR: { x: 506, y: 150 }, RS: { x: 516, y: 154 }, RU: { x: 640, y: 100 },
  UA: { x: 552, y: 124 }, TR: { x: 552, y: 168 }, EG: { x: 542, y: 205 },
  MA: { x: 462, y: 198 }, DZ: { x: 484, y: 204 }, TN: { x: 500, y: 200 },
  NG: { x: 480, y: 245 }, GH: { x: 470, y: 258 }, KE: { x: 552, y: 264 },
  TZ: { x: 548, y: 284 }, UG: { x: 545, y: 268 }, ET: { x: 562, y: 242 },
  ZA: { x: 518, y: 338 }, SA: { x: 580, y: 202 }, AE: { x: 603, y: 212 },
  IL: { x: 560, y: 190 }, JO: { x: 564, y: 198 }, LB: { x: 558, y: 186 },
  IQ: { x: 590, y: 196 }, IR: { x: 617, y: 188 }, AF: { x: 644, y: 178 },
  PK: { x: 633, y: 200 }, IN: { x: 665, y: 235 }, BD: { x: 705, y: 218 },
  NP: { x: 677, y: 186 }, LK: { x: 672, y: 294 }, MM: { x: 735, y: 242 },
  TH: { x: 744, y: 262 }, VN: { x: 758, y: 246 }, KH: { x: 742, y: 260 },
  MY: { x: 740, y: 286 }, SG: { x: 736, y: 298 }, ID: { x: 778, y: 314 },
  PH: { x: 798, y: 252 }, JP: { x: 855, y: 140 }, KR: { x: 810, y: 190 },
  KZ: { x: 645, y: 135 }, UZ: { x: 634, y: 160 }, AZ: { x: 596, y: 162 },
  GE: { x: 582, y: 154 }, AM: { x: 576, y: 166 }, AU: { x: 818, y: 358 },
  NZ: { x: 910, y: 400 },
};

/** Manual label nudges so dense European country names stay readable. */
const LABEL_SHIFTS: Record<string, { dx: number; dy: number }> = {
  GB: { dx: -96, dy: -14 }, IE: { dx: -72, dy: 20 }, NL: { dx: 14, dy: -24 },
  DE: { dx: 15, dy: 24 }, PL: { dx: 15, dy: 28 }, NO: { dx: 15, dy: -8 },
  SE: { dx: 15, dy: 14 }, FR: { dx: -54, dy: 22 }, ES: { dx: -46, dy: 24 },
  IT: { dx: 15, dy: 22 }, BE: { dx: 17, dy: -16 }, DK: { dx: 17, dy: -8 },
  FI: { dx: 17, dy: -12 }, CH: { dx: 17, dy: 26 }, AT: { dx: 17, dy: 12 },
  CZ: { dx: 17, dy: -18 }, PT: { dx: -52, dy: 10 },
  PK: { dx: -64, dy: 2 }, IN: { dx: -10, dy: 30 }, NP: { dx: 14, dy: -8 },
  BD: { dx: 14, dy: -6 }, LK: { dx: 14, dy: 6 }, MM: { dx: -66, dy: 0 },
  TH: { dx: 14, dy: 18 }, VN: { dx: 14, dy: -10 }, MY: { dx: -72, dy: 8 },
  SG: { dx: 14, dy: 16 },
};

/** Detailed coastline outlines (stylised world map, 1000x460). */
const LAND_PATHS: string[] = [
  // Alaska
  "M14,122 L28,98 L50,82 L74,88 L82,108 L54,126 L20,128 Z",
  // North America: Arctic coast, Canada, USA, Mexico, Central America
  "M74,74 L104,60 L130,72 L150,56 L182,52 L214,62 L240,58 L262,74 L270,94 L250,108 L258,126 L238,134 L244,152 L228,158 L234,176 L214,182 L206,202 L218,220 L202,238 L190,224 L178,242 L162,250 L150,232 L136,238 L122,218 L102,224 L90,202 L62,190 L44,162 L52,130 L62,102 Z",
  // Greenland
  "M282,50 L318,40 L344,62 L332,94 L302,104 L280,80 Z",
  // South America
  "M236,262 L254,244 L276,246 L296,258 L310,282 L300,308 L314,332 L298,366 L284,402 L264,428 L252,396 L240,356 L232,316 L230,284 Z",
  // Europe mainland (Iberia, France, Germany, Poland, Balkans, Greece)
  "M446,152 L452,126 L466,106 L482,102 L492,116 L504,104 L518,112 L538,100 L556,112 L552,132 L566,146 L552,162 L534,156 L526,174 L514,192 L504,178 L496,162 L488,176 L474,170 L458,166 Z",
  // Scandinavia
  "M494,66 L516,48 L536,62 L530,90 L510,98 L494,84 Z",
  // Italy boot
  "M492,158 L508,162 L518,184 L510,204 L498,196 L490,174 Z",
  // Africa
  "M454,196 L478,180 L512,178 L538,190 L556,202 L548,230 L562,252 L552,282 L538,322 L516,352 L498,356 L482,330 L464,292 L454,244 L450,216 Z",
  // Asia mainland (Siberia, Central/East Asia) — southern edge runs along
  // the Himalayas / Myanmar coast; India & neighbours are separate shapes below
  "M552,96 L590,78 L650,62 L730,54 L810,66 L872,86 L904,112 L896,142 L868,158 L852,186 L822,202 L800,228 L776,218 L762,248 L742,232 L728,256 L706,238 L700,215 L672,198 L645,205 L628,190 L600,175 L574,150 L556,128 Z",
  // Pakistan
  "M618,178 L642,172 L652,196 L642,228 L624,224 L614,198 Z",
  // India: Gujarat west, Himalayan north, NE corridor, tapering southern tip
  "M642,208 L660,192 L688,196 L706,214 L694,230 L676,238 L668,262 L656,284 L644,258 L632,230 Z",
  // Nepal (thin strip north of India)
  "M664,178 L692,180 L690,192 L666,190 Z",
  // Bangladesh (small country east of India's NE corridor)
  "M696,204 L714,208 L712,228 L698,226 Z",
  // Arabia
  "M562,182 L592,176 L608,196 L600,228 L578,240 L562,218 Z",
  // (India, Pakistan, Nepal, Bangladesh are separate shapes above)
  // SE Asia peninsula + Malay
  "M738,250 L760,254 L756,288 L742,306 L732,276 Z",
  // Indonesia: Sumatra, New Guinea
  "M696,288 L736,302 L730,318 L694,304 Z",
  "M812,296 L858,288 L878,304 L842,320 L810,310 Z",
  // Australia
  "M756,338 L786,324 L826,322 L856,336 L870,362 L848,388 L806,392 L772,380 L752,362 Z",
];

const OCEAN_LABELS: { text: string; x: number; y: number }[] = [
  { text: "ARCTIC OCEAN", x: 700, y: 34 },
  { text: "NORTH PACIFIC OCEAN", x: 52, y: 252 },
  { text: "SOUTH PACIFIC OCEAN", x: 96, y: 322 },
  { text: "NORTH ATLANTIC OCEAN", x: 318, y: 150 },
  { text: "SOUTH ATLANTIC OCEAN", x: 318, y: 330 },
  { text: "INDIAN OCEAN", x: 628, y: 322 },
  { text: "NORTH PACIFIC OCEAN", x: 918, y: 212 },
];

export function WorldMapBoard({
  tickerItems,
  countryCounts,
}: {
  tickerItems: TickerItem[];
  countryCounts: CountryCount[];
}) {
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [hoverCode, setHoverCode] = useState<string | null>(null);
  const shownCode = hoverCode ?? activeCode;
  const shownCount =
    countryCounts.find((entry) => entry.code === shownCode)?.count ?? 0;
  const shownName = countryName(shownCode);
  const topCountries = countryCounts.slice(0, 6);

  const bannerText = shownName
    ? shownCount > 0
      ? `${shownCount} from ${shownName} ${shownCount === 1 ? "wants" : "want"} to stay alive`
      : `Someone from ${shownName} wants to stay alive`
    : "Hover or tap a country — watch it light up as humans join";

  return (
    <section
      className="card-pop mx-auto w-full max-w-4xl bg-paper p-5 sm:p-7"
      aria-label="World map of participants"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold tracking-[0.22em] text-muted">
            ALIVE AROUND THE WORLD
          </p>
          <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
            Where humans are showing up
          </h2>
        </div>
        <p className="text-xs font-bold text-muted">
          {countryCounts.length} countr
          {countryCounts.length === 1 ? "y" : "ies"} represented
        </p>
      </div>

      <svg
        viewBox="0 0 1000 460"
        className="mt-4 w-full overflow-hidden rounded-2xl border-2 border-ink"
        role="img"
        aria-label="World map with markers and names for countries where participants have joined. Hover or tap a marker for its count."
      >
        <rect x="0" y="0" width="1000" height="460" fill="#8fd3e8" />
        {OCEAN_LABELS.map((label) => (
          <text
            key={`${label.text}-${label.x}-${label.y}`}
            x={label.x}
            y={label.y}
            fontSize="13"
            fontWeight="800"
            letterSpacing="2"
            fill="#ffffff"
            opacity="0.85"
          >
            {label.text}
          </text>
        ))}

        {LAND_PATHS.map((d) => (
          <path
            key={d}
            d={d}
            fill="#fdf0b8"
            stroke="#2b2118"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        ))}
        {/* UK, Madagascar, Japan arc, Borneo/Java, Tasmania, NZ */}
        <ellipse cx="454" cy="102" rx="9" ry="17" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" transform="rotate(-18 454 102)" />
        <ellipse cx="578" cy="306" rx="10" ry="24" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" transform="rotate(18 578 306)" />
        {/* Sri Lanka island, southeast of India's tip */}
        <ellipse cx="672" cy="294" rx="7" ry="12" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" transform="rotate(15 672 294)" />
        <ellipse cx="838" cy="172" rx="8" ry="20" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" transform="rotate(24 838 172)" />
        <ellipse cx="855" cy="140" rx="7" ry="18" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" transform="rotate(28 855 140)" />
        <ellipse cx="770" cy="302" rx="24" ry="16" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" />
        <ellipse cx="762" cy="328" rx="30" ry="8" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" />
        <ellipse cx="848" cy="402" rx="12" ry="6" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" />
        <ellipse cx="902" cy="388" rx="8" ry="20" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" transform="rotate(30 902 388)" />
        <ellipse cx="918" cy="414" rx="7" ry="16" fill="#fdf0b8" stroke="#2b2118" strokeWidth="1.8" transform="rotate(32 918 414)" />

        {/* compass rose */}
        <g aria-hidden="true">
          <circle cx="74" cy="386" r="34" fill="#fffdf7" stroke="#2b2118" strokeWidth="2" />
          <polygon
            points="74,356 80,380 98,386 80,392 74,416 68,392 50,386 68,380"
            fill="#2b2118"
          />
          <polygon
            points="74,368 77,383 92,386 77,389 74,404 71,389 56,386 71,383"
            fill="#d9536b"
            transform="rotate(45 74 386)"
          />
          <circle cx="74" cy="386" r="5" fill="#fffdf7" stroke="#2b2118" strokeWidth="2" />
          <text x="74" y="348" textAnchor="middle" fontSize="14" fontWeight="900" fill="#2b2118">N</text>
          <text x="116" y="391" textAnchor="middle" fontSize="13" fontWeight="900" fill="#2b2118">E</text>
          <text x="74" y="436" textAnchor="middle" fontSize="14" fontWeight="900" fill="#2b2118">S</text>
          <text x="32" y="391" textAnchor="middle" fontSize="13" fontWeight="900" fill="#2b2118">W</text>
        </g>

        {(activeCode && !countryCounts.some((e) => e.code === activeCode)
          ? [{ code: activeCode, count: 0 }]
          : []
        ).map((entry) => {
          const point = CENTROIDS[entry.code];
          if (!point) return null;
          const name = countryName(entry.code);
          return (
            <g key={entry.code}>
              <circle
                cx={point.x}
                cy={point.y}
                r="16"
                fill="none"
                stroke="#d9536b"
                strokeWidth="2.5"
                className="map-marker-pulse"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r="8"
                fill="#d9536b"
                stroke="#fffdf7"
                strokeWidth="1.5"
              />
              {name ? (
                <text
                  x={point.x + 13 + (LABEL_SHIFTS[entry.code]?.dx ?? 0)}
                  y={point.y - 9 + (LABEL_SHIFTS[entry.code]?.dy ?? 0)}
                  fontSize="14"
                  fontWeight="800"
                  fill="#2b2118"
                  stroke="#8fd3e8"
                  strokeWidth="3.5"
                  paintOrder="stroke"
                >
                  {name}
                </text>
              ) : null}
            </g>
          );
        })}

        {countryCounts.map((entry) => {
          const point = CENTROIDS[entry.code];
          if (!point) {
            return null;
          }
          const name = countryName(entry.code);
          const isShown = entry.code === shownCode;
          return (
            <g
              key={entry.code}
              role="button"
              tabIndex={0}
              aria-label={`${name ?? entry.code}: ${entry.count} want to stay alive`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => setHoverCode(entry.code)}
              onMouseLeave={() => setHoverCode(null)}
              onFocus={() => setHoverCode(entry.code)}
              onBlur={() => setHoverCode(null)}
              onClick={() => setHoverCode(entry.code)}
            >
              <title>{`${name ?? entry.code}: ${entry.count} want${entry.count === 1 ? "s" : ""} to stay alive`}</title>
              {isShown ? (
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="16"
                  fill="none"
                  stroke="#d9536b"
                  strokeWidth="2.5"
                  className="map-marker-pulse"
                />
              ) : null}
              <circle
                cx={point.x}
                cy={point.y}
                r="11"
                fill="transparent"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r={isShown ? 8 : 5.5}
                fill={isShown ? "#d9536b" : "#2b2118"}
                stroke="#fffdf7"
                strokeWidth="1.5"
              />
              {name ? (
                <text
                  x={point.x + 12 + (LABEL_SHIFTS[entry.code]?.dx ?? 0)}
                  y={point.y - 9 + (LABEL_SHIFTS[entry.code]?.dy ?? 0)}
                  fontSize={isShown ? 15 : 13}
                  fontWeight={isShown ? 900 : 700}
                  fill={isShown ? "#d9536b" : "#2b2118"}
                  stroke="#8fd3e8"
                  strokeWidth="3.5"
                  paintOrder="stroke"
                  pointerEvents="none"
                >
                  {name}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      <div className="mt-3 flex flex-col items-center gap-3 text-center">
        <p
          className="rounded-full border-2 border-ink bg-gold-soft px-4 py-1.5 text-sm font-extrabold"
          role="status"
        >
          {bannerText}
        </p>
        {topCountries.length > 0 ? (
          <p className="text-xs font-semibold leading-5 text-muted">
            {topCountries
              .map(
                (entry) =>
                  `${entry.count} from ${countryName(entry.code) ?? entry.code}`,
              )
              .join(" · ")}
          </p>
        ) : null}
        <p className="text-[11px] font-semibold text-muted">
          Hover or tap any country dot to see how many want to stay alive there.
        </p>
      </div>

      <StayAliveTicker items={tickerItems} onActiveChange={setActiveCode} />
    </section>
  );
}
