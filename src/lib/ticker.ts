import type { CountryCount, TickerItem, TickerPerson } from "./types";

const COUNTRY_NAMES: Record<string, string> = {
  US: "the United States", BR: "Brazil", IN: "India", GB: "the United Kingdom",
  DE: "Germany", FR: "France", JP: "Japan", AU: "Australia", CA: "Canada",
  MX: "Mexico", ES: "Spain", IT: "Italy", NL: "the Netherlands", SE: "Sweden",
  NO: "Norway", PL: "Poland", TR: "Türkiye", EG: "Egypt", NG: "Nigeria",
  KE: "Kenya", ZA: "South Africa", AR: "Argentina", CL: "Chile", CO: "Colombia",
  PH: "the Philippines", ID: "Indonesia", VN: "Vietnam", TH: "Thailand",
  KR: "South Korea", PK: "Pakistan", BD: "Bangladesh", LK: "Sri Lanka",
  NP: "Nepal", MM: "Myanmar", KH: "Cambodia", MY: "Malaysia", SG: "Singapore",
  NZ: "New Zealand", IE: "Ireland", PT: "Portugal", GR: "Greece",
  CZ: "Czechia", AT: "Austria", CH: "Switzerland", BE: "Belgium",
  DK: "Denmark", FI: "Finland", RU: "Russia", UA: "Ukraine", RO: "Romania",
  HU: "Hungary", BG: "Bulgaria", HR: "Croatia", RS: "Serbia", AZ: "Azerbaijan",
  GE: "Georgia", AM: "Armenia", KZ: "Kazakhstan", UZ: "Uzbekistan",
  AF: "Afghanistan", IQ: "Iraq", IR: "Iran", SA: "Saudi Arabia",
  AE: "the United Arab Emirates", IL: "Israel", JO: "Jordan", LB: "Lebanon",
  MA: "Morocco", DZ: "Algeria", TN: "Tunisia", GH: "Ghana", ET: "Ethiopia",
  TZ: "Tanzania", UG: "Uganda", PE: "Peru", VE: "Venezuela", EC: "Ecuador",
  BO: "Bolivia", PY: "Paraguay", UY: "Uruguay", GT: "Guatemala", CU: "Cuba",
  DO: "the Dominican Republic", PA: "Panama", CR: "Costa Rica",
};

export function countryName(code: string | null | undefined): string | null {
  if (!code) {
    return null;
  }
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/u.test(clean) || clean === "XX" || clean === "T1") {
    return null;
  }
  if (clean === "SY" || clean === "KP") {
    return null;
  }
  return COUNTRY_NAMES[clean] ?? clean;
}

export function formatHumanId(humanNumber: number): string {
  return `#${String(humanNumber).padStart(4, "0")}`;
}

function countrySuffix(code: string | null): string {
  const name = countryName(code);
  return name ? ` from ${name}` : " somewhere in the world";
}

/**
 * Rotating "someone from X wants to stay alive" messages, built only from
 * real rows returned by the backend: the visitor's optional country hint, the
 * latest joiners, and the latest check-ins of the current edition.
 */
export function buildTickerItems(input: {
  visitorCountry?: string | null;
  joiners: TickerPerson[];
  checkIns: TickerPerson[];
}): TickerItem[] {
  const items: TickerItem[] = [];

  const visitorCode = input.visitorCountry
    ? input.visitorCountry.trim().toUpperCase()
    : null;
  if (visitorCode && countryName(visitorCode)) {
    items.push({
      text: `Someone from ${countryName(visitorCode)} wants to stay alive`,
      countryCode: visitorCode,
    });
  }

  for (const row of input.joiners) {
    items.push({
      text: `Human ${formatHumanId(row.humanNumber)}${countrySuffix(row.countryCode)} wants to stay alive`,
      countryCode: row.countryCode,
    });
  }

  for (const row of input.checkIns) {
    items.push({
      text: `Human ${formatHumanId(row.humanNumber)}${countrySuffix(row.countryCode)} just checked in — still alive`,
      countryCode: row.countryCode,
    });
  }

  const seen = new Set<string>();
  const unique = items.filter((item) => {
    if (seen.has(item.text)) {
      return false;
    }
    seen.add(item.text);
    return true;
  });

  return unique.length > 0
    ? unique.slice(0, 10)
    : [
        {
          text: "Someone, somewhere in the world, wants to stay alive",
          countryCode: null,
        },
      ];
}

export type { CountryCount, TickerItem };
