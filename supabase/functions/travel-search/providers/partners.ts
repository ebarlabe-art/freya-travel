import type { TravelSearchResult } from './types.ts';
import { dedupeResults } from './results.ts';

// Server only. No live search, redirects or affiliate parameters inferred from a request.
export const partners = [
  { id: 'viator', category: 'activities', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: 'www.viator.com' },
  { id: 'civitatis', category: 'activities', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: 'www.civitatis.com' },
  // No FHDN host until the official affiliate URL format has been verified.
  { id: 'fareharbor', category: 'activities', mode: 'affiliate_link', activation: 'off',
    capabilities: [], host: null },
] as const;

type PartnerId = typeof partners[number]['id'];
type Activity = TravelSearchResult<'activities'>;
type AffiliateLink = { href: string; campaign: string };
export type CommercialOffer = Pick<Activity, 'id' | 'service' | 'title' | 'price'> & {
  provider: PartnerId;
  deeplink: string;
  attribution: { partner: PartnerId; campaign: string; offer: string };
};

// Only operator-approved, static product links. Never populate from body, raw or deeplink.
// The caller resolves the verified account and policy on the server before projection.
export type PartnerPolicy = Partial<Record<PartnerId, {
  activation: 'off' | 'beta' | 'enabled';
  testers?: ReadonlySet<string>;
  links: ReadonlyMap<string, AffiliateLink>;
}>>;

export function partnerRegistry(policy: PartnerPolicy = {}, verifiedUserId?: string) {
  return partners.map(partner => {
    if (!partner.host) return partner;
    try {
      const config = policy[partner.id];
      const activation = config?.activation ?? partner.activation;
      const allowed = activation === 'enabled' ||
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
  ranked: readonly Activity[], policy: PartnerPolicy = {}, verifiedUserId?: string,
): CommercialOffer[] {
  const registry = partnerRegistry(policy, verifiedUserId);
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
        ...(price && { price: { amount: price.amount, currency: price.currency } }),
        attribution: { partner: partner.id, campaign: link.campaign, offer: id },
      });
    } catch {
      // Ignore a malformed entry without logging URLs or provider payloads.
    }
  }
  return dedupeResults(offers);
}
