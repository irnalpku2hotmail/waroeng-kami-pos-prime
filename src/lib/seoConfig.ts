// Central SEO configuration: resolves admin SEO settings (settings table) into
// safe values with fallbacks. Never returns undefined/null/"" values to tags.
// Site URL priority: VITE_SITE_URL → settings.seo_canonical_url → current origin.
// Brand priority: settings.store_name → neutral generic fallback (no hardcoded brand).

export const FALLBACK_SITE_NAME = 'Toko Online';

export const ROBOTS = {
  index: 'index,follow',
  search: 'noindex,follow',
  private: 'noindex,nofollow',
  notFound: 'noindex,follow',
} as const;

const SCHEMA_TYPES = ['Organization', 'LocalBusiness', 'Store', 'WebSite'] as const;
export type SchemaType = (typeof SCHEMA_TYPES)[number];

const str = (v: unknown): string => {
  if (v == null) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number') return String(v);
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    for (const k of ['value', 'name', 'url', 'text']) if (typeof o[k] === 'string') return (o[k] as string).trim();
  }
  return '';
};

const isLovableAsset = (u: string) => /lovable\.dev\/opengraph|lovable_dev/i.test(u);

const normalizeSiteUrl = (u: string) => {
  if (!/^https?:\/\/[^\s]+$/i.test(u) || /lovable(project)?\.(app|dev|com)/i.test(u)) return '';
  return u.replace(/\/+$/, '');
};

const envSiteUrl = () => normalizeSiteUrl(str(import.meta.env.VITE_SITE_URL));
const originUrl = () => (typeof window !== 'undefined' ? window.location.origin.replace(/\/+$/, '') : '');

export interface SeoConfig {
  siteUrl: string;
  siteName: string;
  title: string;
  description: string;
  keywords: string;
  author: string;
  robots: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: string;
  twitterSite: string;
  schemaType: SchemaType;
  favicon: { url: string; type: string } | null;
  local: { area: string; city: string; province: string; country: string; serviceAreas: string[]; description: string } | null;
  business: {
    telephone: string;
    email: string;
    streetAddress: string;
    postalCode: string;
    latitude: number | null;
    longitude: number | null;
    openingHours: ReturnType<typeof parseOpeningHours>;
    socialProfiles: string[];
  };
}

/** Replace "{site}" placeholder with the configured store name. */
export const withSite = (text: string, siteName: string) => text.replace(/\{site\}/g, siteName);

const DAY_ALIASES: Record<string, number> = {
  mo: 0, mon: 0, monday: 0, senin: 0,
  tu: 1, tue: 1, tues: 1, tuesday: 1, selasa: 1,
  we: 2, wed: 2, wednesday: 2, rabu: 2,
  th: 3, thu: 3, thur: 3, thurs: 3, thursday: 3, kamis: 3,
  fr: 4, fri: 4, friday: 4, jumat: 4,
  sa: 5, sat: 5, saturday: 5, sabtu: 5,
  su: 6, sun: 6, sunday: 6, minggu: 6,
};
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const parseOpeningHours = (value: unknown) => {
  if (typeof value !== 'string') return [];
  return value.split(/[\n;]/).map((line) => {
    const match = line.trim().match(/^(.+?)\s+(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const [, daysText, openHour, openMinute, closeHour, closeMinute] = match;
    const openH = Number(openHour), openM = Number(openMinute), closeH = Number(closeHour), closeM = Number(closeMinute);
    if (openH > 23 || closeH > 23 || openM > 59 || closeM > 59) return null;

    const indices = new Set<number>();
    for (const token of daysText.split(/\s*[,/]\s*/)) {
      const parts = token.split(/\s*-\s*/).map((part) => part.toLowerCase().replace(/\./g, '').trim());
      const start = DAY_ALIASES[parts[0]];
      const end = parts.length > 1 ? DAY_ALIASES[parts[1]] : start;
      if (start === undefined || end === undefined) continue;
      let day = start;
      for (let count = 0; count < 7; count += 1) {
        indices.add(day);
        if (day === end) break;
        day = (day + 1) % 7;
      }
    }
    if (!indices.size) return null;
    return {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [...indices].sort((a, b) => a - b).map((index) => `https://schema.org/${DAY_NAMES[index]}`),
      opens: `${String(openH).padStart(2, '0')}:${String(openM).padStart(2, '0')}`,
      closes: `${String(closeH).padStart(2, '0')}:${String(closeM).padStart(2, '0')}`,
    };
  }).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
};

const parseSocialProfiles = (value: unknown) => {
  const values = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[\n,]/) : [];
  return [...new Set(values.map(str).filter((url) => {
    try { return ['http:', 'https:'].includes(new URL(url).protocol); } catch { return false; }
  }))];
};

const parseCoordinate = (value: unknown, min: number, max: number): number | null => {
  const raw = str(value);
  if (!raw) return null;
  const coordinate = Number(raw);
  return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max ? coordinate : null;
};

export const resolveSeoConfig = (s: Record<string, any> | undefined): SeoConfig => {
  s = s || {};
  const siteName = str(s.store_name) || FALLBACK_SITE_NAME;
  const localOn = s.local_seo_enabled === true || str(s.local_seo_enabled) === 'true';
  const areas = Array.isArray(s.service_areas) ? s.service_areas.map(str).filter(Boolean) : [];
  const local = localOn && (str(s.primary_area) || str(s.city))
    ? { area: str(s.primary_area), city: str(s.city), province: str(s.province), country: str(s.country), serviceAreas: areas, description: str(s.local_seo_description) }
    : null;
  const where = local ? [local.area, local.city].filter(Boolean).join(', ') : '';
  const title = str(s.seo_title) || (where ? `${siteName} — Belanja Mudah di ${where}` : `${siteName} — Belanja Mudah & Berkualitas`);
  const description =
    str(s.seo_description) || local?.description ||
    (where ? `${siteName} — belanja online mudah & hemat untuk wilayah ${where}. Temukan produk pilihan dengan harga terbaik.`
      : `${siteName} — belanja online mudah, hemat & berkualitas. Temukan produk pilihan dengan harga terbaik.`);
  const ogImageRaw = str(s.seo_og_image);
  const robots = str(s.seo_robots);
  const tw = str(s.seo_twitter_site);
  const fav = s.favicon_url;
  const favUrl = str(fav?.url ?? fav);
  const schemaRaw = str(s.seo_schema_type);
  return {
    siteUrl: envSiteUrl() || normalizeSiteUrl(str(s.seo_canonical_url)) || originUrl(),
    siteName,
    title,
    description,
    keywords: str(s.seo_keywords),
    author: str(s.seo_author) || siteName,
    robots: /^(no)?index,(no)?follow$/.test(robots) ? robots : ROBOTS.index,
    ogTitle: str(s.seo_og_title) || title,
    ogDescription: str(s.seo_og_description) || description,
    ogImage: /^https:\/\//.test(ogImageRaw) && !isLovableAsset(ogImageRaw) ? ogImageRaw : '',
    twitterCard: str(s.seo_twitter_card) || 'summary_large_image',
    twitterSite: /^@?\w{1,15}$/.test(tw) && !/lovable/i.test(tw) ? (tw.startsWith('@') ? tw : `@${tw}`) : '',
    schemaType: (SCHEMA_TYPES as readonly string[]).includes(schemaRaw) ? (schemaRaw as SchemaType) : 'Store',
    favicon: /^https:\/\//.test(favUrl) ? { url: favUrl, type: str(fav?.type) || 'image/png' } : null,
    local,
    business: {
      telephone: str(s.store_phone),
      email: str(s.store_email),
      streetAddress: str(s.store_address),
      postalCode: str(s.postal_code),
      latitude: parseCoordinate(s.latitude, -90, 90),
      longitude: parseCoordinate(s.longitude, -180, 180),
      openingHours: parseOpeningHours(s.opening_hours),
      socialProfiles: parseSocialProfiles(s.social_profiles),
    },
  };
};

/** Site-level JSON-LD: WebSite + business entity (per seo_schema_type), no duplicates. */
export const buildSiteJsonLd = (cfg: SeoConfig) => {
  const url = `${cfg.siteUrl}/`;
  const website: Record<string, unknown> = {
    '@type': 'WebSite', '@id': `${url}#website`, name: cfg.siteName, url,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${cfg.siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
  if (cfg.schemaType === 'WebSite') return { '@context': 'https://schema.org', ...website };
  const entity: Record<string, unknown> = {
    '@type': cfg.schemaType, '@id': `${url}#org`, name: cfg.siteName, url,
    ...(cfg.favicon ? { logo: cfg.favicon.url } : {}),
    ...(cfg.ogImage ? { image: cfg.ogImage } : {}),
  };
  const business = cfg.business;
  if (business.telephone) entity.telephone = business.telephone;
  if (business.email) entity.email = business.email;
  if (business.latitude !== null && business.longitude !== null) {
    entity.geo = { '@type': 'GeoCoordinates', latitude: business.latitude, longitude: business.longitude };
  }
  if (business.openingHours.length) entity.openingHoursSpecification = business.openingHours;
  if (business.socialProfiles.length) entity.sameAs = business.socialProfiles;
  const l = cfg.local;
  const address: Record<string, string> = {
    '@type': 'PostalAddress',
    ...(business.streetAddress ? { streetAddress: business.streetAddress } : {}),
    ...(business.postalCode ? { postalCode: business.postalCode } : {}),
    ...(l?.area ? { addressLocality: l.city ? `${l.area}, ${l.city}` : l.area } : l?.city ? { addressLocality: l.city } : {}),
    ...(l?.province ? { addressRegion: l.province } : {}),
    ...(l?.country ? { addressCountry: l.country } : {}),
  };
  if (Object.keys(address).length > 1) {
    if (cfg.schemaType === 'Organization') entity.location = { '@type': 'Place', address };
    else entity.address = address;
  }
  if (l) {
    const served = l.serviceAreas.length ? l.serviceAreas : [l.area].filter(Boolean);
    if (served.length) entity.areaServed = served.map((n) => ({ '@type': 'Place', name: l.city ? `${n}, ${l.city}` : n }));
  }
  website.publisher = { '@id': `${url}#org` };
  return { '@context': 'https://schema.org', '@graph': [website, entity] };
};

/** Escape "<" so JSON-LD can never break out of its <script> tag. */
export const safeJsonLd = (data: unknown) => (JSON.stringify(data) ?? '{}').replace(/</g, '\\u003c');

/** BreadcrumbList JSON-LD with absolute URLs built from the dynamic site URL. */
export const buildBreadcrumbJsonLd = (cfg: SeoConfig, items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem', position: i + 1, name: it.name, item: `${cfg.siteUrl}${it.path}`,
  })),
});
