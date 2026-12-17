import type { ResultService, TravelSearchResult } from './types.ts';
import { dedupeResults } from './results.ts';

// Server only. No live search, redirects or affiliate parameters inferred from a request.
const insuranceIds = ['intermundial', 'iati', 'heymondo', 'chapka', 'allianztravel', 'axaassistance', 'worldnomads', 'safetywing', 'europassistance'] as const;
export const partners = [
  { id: 'viator', category: 'activities', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: 'www.viator.com' },
  { id: 'civitatis', category: 'activities', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: 'www.civitatis.com' },
  // No FHDN host until the official affiliate URL format has been verified.
  { id: 'fareharbor', category: 'activities', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null },
  // Reserve canonical IDs across both channels until the program is reviewed.
  { id: 'discovercars', category: 'cars', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'yesim', category: 'esim', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'saily', category: 'esim', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'holafly', category: 'esim', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  // Affiliate links use PILOT_EXPEDIA only, independently of the B2B adapter.
  { id: 'expedia', category: 'hotels', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'agoda', category: 'hotels', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'tripcom', category: 'hotels', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'kayak', category: 'flights', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'ferryhopper', category: 'mobility', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [], routeModes: ['ferry'] },
  { id: 'omio', category: 'mobility', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [], routeModes: ['train','bus'] },
  { id: 'thefork', category: 'restaurants', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'opentable', category: 'restaurants', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'byfood', category: 'activities', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  { id: 'autoreserve', category: 'restaurants', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] },
  // Require legal and commercial approval per brand before assigning a host and link hashes.
  ...insuranceIds.map(id => ({ id, category: 'insurance', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null, linkHashes: [] } as const)),
] as const;

export type Program = {
  brand: string; category: ResultService; host: string; linkHashes: readonly string[];
};
export const travelpayouts = {
  id: 'travelpayouts', activation: 'off', mode: 'affiliate_link',
  approvedPrograms: [] as readonly Program[],
} as const;

// Only reviewed programs in code. Neither request nor environment can add a brand.
// Reserve direct adapters even when disabled or not yet available for live search.
export function commercialPartners(programs = travelpayouts.approvedPrograms) {
  const reserved = new Set<string>([...partners.map(p => p.id), travelpayouts.id,
    'skyscanner', 'booking']);
  const indirect = programs.flatMap(({brand, category, host, linkHashes}) => {
    if (!/^[a-z][a-z0-9]{0,47}$/.test(brand) || reserved.has(brand) ||
        !['activities','flights','hotels','cars','mobility','esim','restaurants'].includes(category) ||
        !/^[a-z0-9-]+(?:[.][a-z0-9-]+)+$/.test(host)) return [];
    reserved.add(brand);
    return [{ id: `travelpayouts_${brand}` as const, category, host, network: travelpayouts.id,
      brand, linkHashes, activation: travelpayouts.activation, mode: travelpayouts.mode, capabilities: [] }];
  });
  return [...partners, ...indirect];
}

type PartnerId = typeof partners[number]['id'] | `travelpayouts_${string}`;
type OfferResult = TravelSearchResult<ResultService>;
type AffiliateLink = { href: string; campaign: string };
export type CommercialOffer = Pick<OfferResult, 'id' | 'service' | 'title' | 'price'> & {
  provider: PartnerId;
  deeplink: string;
  network?: typeof travelpayouts.id;
  brand?: string;
  attribution: { partner: PartnerId; campaign: string; offer: string };
};

// Only operator-approved, static product links. Never populate from body, raw or deeplink.
// The caller resolves the verified account and policy on the server before projection.
export type PartnerPolicy = Partial<Record<PartnerId, {
  activation: 'off' | 'beta' | 'enabled';
  testers?: ReadonlySet<string>;
  links: ReadonlyMap<string, AffiliateLink>;
}>>;

export function partnerRegistry(policy: PartnerPolicy = {}, verifiedUserId?: string, programs = travelpayouts.approvedPrograms) {
  return commercialPartners(programs).map(partner => {
    if (!partner.host) return partner;
    try {
      const config = policy[partner.id];
      const activation = config?.activation ?? partner.activation;
      const allowed = (activation === 'enabled' && !('linkHashes' in partner)) ||
        (activation === 'beta' && !!verifiedUserId && config?.testers?.has(verifiedUserId) === true);
      return { ...partner, activation,
        capabilities: allowed && config?.links.size ? [partner.mode] : partner.capabilities };
    } catch {
      return partner;
    }
  });
}

// Decorate AFTER recommendation. Keep the original ranking and deduplicate only
// the commercial projection. No call to a partner can delay ordinary search.
export function commercialOffers(
  ranked: readonly OfferResult[], policy: PartnerPolicy = {}, verifiedUserId?: string,
  programs = travelpayouts.approvedPrograms,
): CommercialOffer[] {
  const registry = partnerRegistry(policy, verifiedUserId, programs);
  const offers: CommercialOffer[] = [];
  for (const result of ranked) {
    try {
      const partner = registry.find(p => p.id === result.provider);
      if (!partner?.capabilities.length || result.service !== partner.category) continue;
      const link = policy[partner.id]?.links.get(result.id);
      if (!link || !link.campaign.trim()) continue;
      const url = new URL(link.href);
      if (url.href !== link.href || url.origin !== 'https://' + partner.host || url.username || url.password || url.hash) continue;
      const { id, title, service, price } = result;
      offers.push({
        id, title, service, provider: partner.id, deeplink: link.href,
        ...('network' in partner && {network: partner.network, brand: partner.brand}),
        ...(price && { price: { amount: price.amount, currency: price.currency } }),
        attribution: { partner: partner.id, campaign: link.campaign, offer: id },
      });
    } catch {
      // Ignore a malformed entry without logging URLs or provider payloads.
    }
  }
  return dedupeResults(offers);
}
